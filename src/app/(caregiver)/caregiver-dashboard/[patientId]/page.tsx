import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { assertCaregiverAccess } from "@/lib/caregiver/queries";
import { getLatestReadingsForUser } from "@/lib/health/queries";
import { METRIC_META } from "@/lib/health/metricMeta";
import { MetricCard } from "@/components/ui/MetricCard";
import { CaregiverNav } from "@/components/CaregiverNav";
import { db } from "@/lib/db";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function CaregiverPatientDetailPage({ params }: { params: { patientId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (session.user.role !== "CAREGIVER") redirect("/dashboard");

  const caregiverId = session.user.id as string;

  // Permission check happens BEFORE any patient data is fetched — a
  // caregiver guessing a patientId in the URL gets nothing, not a
  // partially-rendered page that leaks data before erroring.
  try {
    await assertCaregiverAccess(caregiverId, params.patientId);
  } catch {
    notFound();
  }

  const [patient, readings] = await Promise.all([
    db.user.findUnique({ where: { id: params.patientId }, include: { profile: true } }),
    getLatestReadingsForUser(params.patientId),
  ]);

  if (!patient) notFound();

  return (
    <div className="min-h-screen bg-gray-50">
      <CaregiverNav />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link href="/caregiver-dashboard" className="mb-4 inline-flex items-center gap-1 text-base font-medium text-blue-700">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to patients
        </Link>

        <h1 className="mb-6 text-3xl font-bold">{patient.profile?.displayName ?? "Patient"}</h1>

        {readings.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-gray-300 p-8 text-center text-lg text-gray-600">
            No health updates logged yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {readings.map((reading) => (
              <MetricCard
                key={reading.type}
                type={reading.type}
                label={METRIC_META[reading.type].label}
                valuePrimary={reading.valuePrimary}
                valueSecondary={reading.valueSecondary}
                unit={reading.unit}
                recordedAt={reading.recordedAt.toISOString()}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
