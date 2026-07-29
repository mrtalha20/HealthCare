import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { randomBytes } from "crypto";

// Short, speakable code — 6 uppercase alphanumeric chars, excludes
// ambiguous characters (0/O, 1/I/L) since this is often read aloud over
// the phone between a patient and their adult child.
const SAFE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  const bytes = randomBytes(6);
  return Array.from(bytes, (b) => SAFE_CHARS[b % SAFE_CHARS.length]).join("");
}

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id as string;

  // Only patients generate invites — a caregiver inviting another
  // caregiver isn't a flow this app supports (yet), so this is an
  // explicit guard rather than an accidental gap.
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "PATIENT") {
    return NextResponse.json({ error: "Only patients can invite caregivers." }, { status: 403 });
  }

  // Invalidate any previous unused invite codes before issuing a new one,
  // so a patient never has multiple live codes floating around.
  await db.caregiverInvite.updateMany({
    where: { patientId: userId, usedAt: null },
    data: { usedAt: new Date() },
  });

  const code = generateCode();
  const invite = await db.caregiverInvite.create({
    data: {
      code,
      patientId: userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  return NextResponse.json({ code: invite.code, expiresAt: invite.expiresAt });
}
