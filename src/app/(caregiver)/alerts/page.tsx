import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { CaregiverNav } from "@/components/CaregiverNav";
import { AcknowledgeButton } from "@/components/caregiver/AcknowledgeButton";
import { AlertTriangle, Info } from "lucide-react";

const SEVERITY_STYLE: Record<string, { border: string; bg: string; icon: typeof AlertTriangle }> = {
  CRITICAL: { border: "border-red-300", bg: "bg-red-50", icon: AlertTriangle },
  WARNING: { border: "border-orange-300", bg: "bg-orange-50", icon: AlertTriangle },
  INFO: { border: "border-blue-300", bg: "bg-blue-50", icon: Info },
};

export default async function AlertsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (session.user.role !== "CAREGIVER") redirect("/dashboard");

  const caregiverId = session.user.id as string;

  // Only alerts for patients with an ACCEPTED link to this caregiver —
  // scoping happens at the query level, not by filtering a broader list
  // client-side, so there's no path where unscoped data ever leaves the
  // server.
  const links = await db.caregiverLink.findMany({
    where: { caregiverId, acceptedAt: { not: null } },
    select: { patientId: true },
  });
  const patientIds = links.map((l) => l.patientId);

  const alerts = patientIds.length
    ? await db.alert.findMany({
        where: { userId: { in: patientIds }, acknowledgedAt: null },
        orderBy: { createdAt: "desc" },
        include: { user: { include: { profile: true } } },
      })
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <CaregiverNav />

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold">Alerts</h1>

        {alerts.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-gray-300 p-8 text-center text-lg text-gray-600">
            No active alerts. Everything looks fine right now.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {alerts.map((alert) => {
              const style = SEVERITY_STYLE[alert.severity] ?? SEVERITY_STYLE.INFO;
              const Icon = style.icon;
              return (
                <li key={alert.id} className={`rounded-2xl border-2 p-5 ${style.border} ${style.bg}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex gap-3">
                      <Icon className="mt-1 h-6 w-6 flex-shrink-0 text-gray-700" aria-hidden="true" />
                      <div>
                        <p className="text-lg font-semibold">{alert.user.profile?.displayName ?? "Patient"}</p>
                        <p className="text-base text-gray-700">{alert.message}</p>
                        <p className="mt-1 text-sm text-gray-500">
                          {new Date(alert.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                      </div>
                    </div>
                    <AcknowledgeButton alertId={alert.id} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
