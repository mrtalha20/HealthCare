import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { CaregiverLinkSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const caregiverId = session.user.id as string;

  const user = await db.user.findUnique({ where: { id: caregiverId } });
  if (!user || user.role !== "CAREGIVER") {
    return NextResponse.json({ error: "Only caregiver accounts can redeem an invite code." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = CaregiverLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid code." }, { status: 400 });
  }

  const code = parsed.data.inviteCode.trim().toUpperCase();
  const invite = await db.caregiverInvite.findUnique({ where: { code } });

  if (!invite) {
    return NextResponse.json({ error: "That code doesn't match any account. Please double-check it." }, { status: 404 });
  }
  if (invite.usedAt) {
    return NextResponse.json({ error: "That code has already been used. Ask the patient for a new one." }, { status: 410 });
  }
  if (invite.expiresAt < new Date()) {
    return NextResponse.json({ error: "That code has expired. Ask the patient for a new one." }, { status: 410 });
  }
  if (invite.patientId === caregiverId) {
    return NextResponse.json({ error: "You can't link to your own account." }, { status: 400 });
  }

  const existingLink = await db.caregiverLink.findUnique({
    where: { patientId_caregiverId: { patientId: invite.patientId, caregiverId } },
  });
  if (existingLink) {
    return NextResponse.json({ error: "You're already connected to this patient." }, { status: 409 });
  }

  // Mark invite used and create the link as a single transaction — never
  // want a half-redeemed code (used but no link) if something fails
  // partway through.
  const [, link] = await db.$transaction([
    db.caregiverInvite.update({ where: { id: invite.id }, data: { usedAt: new Date() } }),
    db.caregiverLink.create({
      data: {
        patientId: invite.patientId,
        caregiverId,
        permissionLevel: "VIEW_AND_ALERTS",
        acceptedAt: new Date(),
      },
    }),
  ]);

  await db.auditLog.create({
    data: { userId: caregiverId, action: "caregiver.link.create", targetId: link.id },
  });

  return NextResponse.json({ link }, { status: 201 });
}
