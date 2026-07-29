// Pushes pending local writes to the server whenever connectivity returns.
// Called from: a 'online' event listener, a periodic interval, and the
// Service Worker's Background Sync event (registered in sw.ts).

import { getPendingMetrics, markSynced, markFailed, LocalMetric } from "./localStore";

let syncInProgress = false;

export async function syncPendingMetrics(): Promise<{ synced: number; failed: number }> {
  if (syncInProgress) return { synced: 0, failed: 0 }; // avoid overlapping runs
  if (!navigator.onLine) return { synced: 0, failed: 0 };

  syncInProgress = true;
  let synced = 0;
  let failed = 0;

  try {
    const pending = await getPendingMetrics();

    for (const metric of pending) {
      try {
        const res = await fetch("/api/metrics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toApiPayload(metric)),
        });

        if (res.ok) {
          const data = await res.json();
          await markSynced(metric.localId, data.metric.id);
          synced++;
        } else {
          await markFailed(metric.localId);
          failed++;
        }
      } catch {
        // Network dropped mid-sync — leave as 'pending' (not 'failed') so
        // we retry next time rather than giving up after one blip.
        failed++;
      }
    }
  } finally {
    syncInProgress = false;
  }

  return { synced, failed };
}

function toApiPayload(metric: LocalMetric) {
  return {
    type: metric.type,
    valuePrimary: metric.valuePrimary,
    valueSecondary: metric.valueSecondary ?? null,
    unit: metric.unit,
    source: metric.source,
    rawVoiceTranscript: metric.rawVoiceTranscript ?? null,
    recordedAt: metric.recordedAt,
  };
}

// Call this once from a top-level client component (e.g. app shell) to
// wire up automatic sync-on-reconnect.
export function registerSyncListeners() {
  if (typeof window === "undefined") return;
  window.addEventListener("online", () => {
    syncPendingMetrics();
  });
  // Safety net in case the 'online' event is missed (some mobile browsers).
  setInterval(() => {
    if (navigator.onLine) syncPendingMetrics();
  }, 60_000);
}
