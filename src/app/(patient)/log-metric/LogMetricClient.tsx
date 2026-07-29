"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MetricType } from "@prisma/client";
import { VoiceMicButton } from "@/components/ui/VoiceMicButton";
import { ManualMetricForm } from "@/components/ui/ManualMetricForm";
import { PatientNav } from "@/components/PatientNav";
import { METRIC_META } from "@/lib/health/metricMeta";
import { saveMetricLocally } from "@/lib/offline/localStore";
import { syncPendingMetrics } from "@/lib/offline/syncManager";
import { CheckCircle2 } from "lucide-react";

type Entry = { type: MetricType; valuePrimary: number; valueSecondary: number | null };

export function LogMetricClient({ voiceOnlyMode }: { voiceOnlyMode: boolean }) {
  const router = useRouter();
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // Single save path for BOTH voice and manual entry: write to the local
  // IndexedDB store first (instant, works offline), then attempt an
  // immediate sync. If that sync fails (offline, server error), the
  // background syncManager will retry later — the user never sees a
  // failure for what is, from their point of view, a successful save.
  async function saveEntry(entry: Entry, source: "VOICE" | "MANUAL", rawTranscript?: string) {
    const meta = METRIC_META[entry.type];

    await saveMetricLocally({
      type: entry.type,
      valuePrimary: entry.valuePrimary,
      valueSecondary: entry.valueSecondary,
      unit: meta.unit,
      source,
      rawVoiceTranscript: rawTranscript ?? null,
      recordedAt: new Date().toISOString(),
    });

    // Fire-and-forget sync attempt — UI doesn't wait on this.
    syncPendingMetrics();

    setSavedMessage(`${meta.label} saved.`);
    setTimeout(() => setSavedMessage(null), 4000);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientNav />

      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold">Log a health update</h1>

        {savedMessage && (
          <div role="status" className="mb-6 flex items-center gap-2 rounded-xl border-2 border-green-300 bg-green-50 p-4 text-lg">
            <CheckCircle2 className="h-6 w-6 text-green-700" aria-hidden="true" />
            {savedMessage}
          </div>
        )}

        <section className="mb-8 rounded-2xl border-2 border-blue-200 bg-blue-50/50 p-6">
          <h2 className="mb-4 text-center text-xl font-semibold">Speak your update</h2>
          <VoiceMicButton
            onConfirmed={(intent) =>
              saveEntry(
                { type: intent.type as MetricType, valuePrimary: intent.valuePrimary, valueSecondary: intent.valueSecondary },
                "VOICE",
                intent.rawTranscript
              )
            }
          />
        </section>

        {voiceOnlyMode ? (
          // Respect the user's stated preference, but never trap them:
          // voice recognition can fail (background noise, unclear speech),
          // so the manual form stays reachable behind a deliberate extra
          // tap rather than being removed from the DOM entirely.
          <details className="rounded-2xl border-2 border-gray-200 bg-white">
            <summary className="cursor-pointer p-4 text-lg font-medium text-gray-700">
              Having trouble with voice? Tap here to type instead
            </summary>
            <div className="p-4 pt-0">
              <ManualMetricForm onSubmit={(entry) => saveEntry(entry, "MANUAL")} />
            </div>
          </details>
        ) : (
          <>
            <div className="mb-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-300" />
              <span className="text-base text-gray-500">or type it in</span>
              <div className="h-px flex-1 bg-gray-300" />
            </div>
            <ManualMetricForm onSubmit={(entry) => saveEntry(entry, "MANUAL")} />
          </>
        )}
      </main>
    </div>
  );
}
