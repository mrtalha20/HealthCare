import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getLatestReadingsForUser } from "@/lib/health/queries";
import { METRIC_META } from "@/lib/health/metricMeta";
import { MetricCard } from "@/components/ui/MetricCard";
import { PatientNav } from "@/components/PatientNav";
import { OfflineIndicator } from "@/components/ui/OfflineIndicator";
import { BigButton } from "@/components/ui/BigButton";
import Link from "next/link";
import { Mic } from "lucide-react";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = session.user.id as string;
  const readings = await getLatestReadingsForUser(userId);

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientNav />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold">
            Hi {session.user.name?.split(" ")[0] ?? "there"} 👋
          </h1>
        </div>

        <div className="mb-6">
          <OfflineIndicator />
        </div>

        {/* Primary call-to-action is voice logging — front and center,
            not buried in a menu, since that's the headline feature. */}
        <Link href="/log-metric" className="mb-8 block">
          <BigButton className="flex w-full items-center justify-center gap-3 text-xl">
            <Mic className="h-6 w-6" aria-hidden="true" />
            Log a health update
          </BigButton>
        </Link>

        {readings.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-300 p-10 text-center">
            <p className="text-xl text-gray-700">No health updates yet.</p>
            <p className="mt-2 text-base text-gray-500">
              Tap "Log a health update" above to record your first one — by voice or by typing.
            </p>
          </div>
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
