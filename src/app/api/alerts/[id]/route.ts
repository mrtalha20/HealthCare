import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertCaregiverAccess } from "@/lib/caregiver/queries";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const actorId = session.user.id as string;
  const role = session.user.role as string;

  const alert = await db.alert.findUnique({ where: { id: params.id } });
  if (!alert) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }

  // A patient can always acknowledge their own alert. A caregiver can
  // only acknowledge it if they actually have an accepted link to that
  // patient — re-checked here even though the alerts list is already
  // filtered, because this endpoint could be hit directly.
  const isOwner = alert.userId === actorId;
  if (!isOwner) {
    if (role !== "CAREGIVER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    try {
      await assertCaregiverAccess(actorId, alert.userId);
    } catch {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const updated = await db.alert.update({
    where: { id: params.id },
    data: { acknowledgedAt: new Date() },
  });

  await db.auditLog.create({
    data: { userId: actorId, action: "alert.acknowledge", targetId: alert.id },
  });

  return NextResponse.json({ alert: updated });
}
