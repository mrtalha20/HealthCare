import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getMetricHistory } from "@/lib/health/queries";
import { METRIC_META, TRACKED_METRIC_TYPES } from "@/lib/health/metricMeta";
import { interpretMetric } from "@/lib/health/plainLanguage";
import { PatientNav } from "@/components/PatientNav";
import { MetricType } from "@prisma/client";
import { Mic, Keyboard } from "lucide-react";

const COLOR_DOT: Record<string, string> = {
  green: "bg-green-500",
  yellow: "bg-yellow-500",
  orange: "bg-orange-500",
  red: "bg-red-500",
  gray: "bg-gray-400",
};

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: { type?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = session.user.id as string;
  const filterType = (searchParams.type as MetricType) || undefined;
  const entries = await getMetricHistory(userId, filterType, 100);

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientNav />

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold">Your history</h1>

        {/* Plain <a> links, not a JS-driven select, so this filter works
            with zero client JS and is trivially screen-reader friendly. */}
        <nav aria-label="Filter by metric type" className="mb-6 flex flex-wrap gap-2">
          <FilterPill href="/history" label="All" active={!filterType} />
          {TRACKED_METRIC_TYPES.map((t) => (
            <FilterPill key={t} href={`/history?type=${t}`} label={METRIC_META[t].label} active={filterType === t} />
          ))}
        </nav>

        {entries.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-gray-300 p-8 text-center text-lg text-gray-600">
            No entries yet for this filter.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {entries.map((entry) => {
              const interpretation = interpretMetric(entry.type, entry.valuePrimary, entry.valueSecondary);
              const meta = METRIC_META[entry.type];
              const displayValue =
                entry.valueSecondary != null ? `${entry.valuePrimary}/${entry.valueSecondary}` : `${entry.valuePrimary}`;

              return (
                <li
                  key={entry.id}
                  className="flex items-center gap-4 rounded-xl border-2 border-gray-200 bg-white p-4"
                >
                  <span
                    className={`h-3 w-3 flex-shrink-0 rounded-full ${COLOR_DOT[interpretation.colorToken]}`}
                    aria-hidden="true"
                  />
                  <div className="flex-1">
                    <p className="text-lg font-semibold">
                      {meta.label}: {displayValue} {entry.unit}
                    </p>
                    <p className="text-base text-gray-600">{interpretation.headline}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      {entry.source === "VOICE" ? (
                        <Mic className="h-4 w-4" aria-label="Logged by voice" />
                      ) : (
                        <Keyboard className="h-4 w-4" aria-label="Logged manually" />
                      )}
                    </span>
                    <time dateTime={entry.recordedAt.toISOString()}>
                      {entry.recordedAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </time>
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

function FilterPill({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <a
      href={href}
      aria-current={active ? "true" : undefined}
      className={`rounded-full border-2 px-4 py-2 text-base font-medium ${
        active ? "border-blue-700 bg-blue-700 text-white" : "border-gray-300 text-gray-700 hover:bg-gray-100"
      }`}
    >
      {label}
    </a>
  );
}
