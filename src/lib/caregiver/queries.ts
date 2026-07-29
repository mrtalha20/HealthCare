import { db } from "@/lib/db";

// Single source of truth for "does this caregiver have permission to see
// this patient's data". Every caregiver-facing route/page MUST go through
// this rather than re-implementing the check, so a permission bug can't
// silently exist in only one of several places.
export async function assertCaregiverAccess(caregiverId: string, patientId: string) {
  const link = await db.caregiverLink.findUnique({
    where: { patientId_caregiverId: { patientId, caregiverId } },
  });
  if (!link || !link.acceptedAt) {
    throw new Error("FORBIDDEN");
  }
  return link;
}

export interface PatientSummary {
  patientId: string;
  displayName: string;
  permissionLevel: string;
  unacknowledgedAlertCount: number;
  lastReadingAt: Date | null;
}

export async function getLinkedPatients(caregiverId: string): Promise<PatientSummary[]> {
  const links = await db.caregiverLink.findMany({
    where: { caregiverId, acceptedAt: { not: null } },
    include: {
      patient: {
        include: { profile: true },
      },
    },
  });

  const summaries = await Promise.all(
    links.map(async (link) => {
      const [alertCount, lastReading] = await Promise.all([
        db.alert.count({ where: { userId: link.patientId, acknowledgedAt: null } }),
        db.healthMetric.findFirst({ where: { userId: link.patientId }, orderBy: { recordedAt: "desc" } }),
      ]);

      return {
        patientId: link.patientId,
        displayName: link.patient.profile?.displayName ?? "Patient",
        permissionLevel: link.permissionLevel,
        unacknowledgedAlertCount: alertCount,
        lastReadingAt: lastReading?.recordedAt ?? null,
      };
    })
  );

  return summaries;
}
