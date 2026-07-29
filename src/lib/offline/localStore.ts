// Local-first data layer. Every write goes here FIRST (instant, works
// offline), then syncManager pushes it to the server when online.
// This is the architectural difference between "offline mode" as an
// afterthought and true offline-first design.

import Dexie, { Table } from "dexie";

export interface LocalMetric {
  localId: string;          // generated client-side (crypto.randomUUID)
  serverId?: string;        // filled in once synced
  type: string;
  valuePrimary: number;
  valueSecondary?: number | null;
  unit: string;
  source: "VOICE" | "MANUAL" | "DEVICE";
  rawVoiceTranscript?: string | null;
  recordedAt: string;       // ISO string
  syncStatus: "pending" | "synced" | "failed";
  createdAt: string;
}

class HealthDB extends Dexie {
  metrics!: Table<LocalMetric, string>;

  constructor() {
    super("health-dashboard-local");
    this.version(1).stores({
      // localId is the primary key; index syncStatus for fast pending-queue queries
      metrics: "localId, syncStatus, recordedAt, type",
    });
  }
}

export const localDB = typeof window !== "undefined" ? new HealthDB() : (null as unknown as HealthDB);

export async function saveMetricLocally(metric: Omit<LocalMetric, "localId" | "syncStatus" | "createdAt">): Promise<LocalMetric> {
  const record: LocalMetric = {
    ...metric,
    localId: crypto.randomUUID(),
    syncStatus: "pending",
    createdAt: new Date().toISOString(),
  };
  await localDB.metrics.add(record);
  return record;
}

export async function getPendingMetrics(): Promise<LocalMetric[]> {
  return localDB.metrics.where("syncStatus").equals("pending").toArray();
}

export async function markSynced(localId: string, serverId: string): Promise<void> {
  await localDB.metrics.update(localId, { syncStatus: "synced", serverId });
}

export async function markFailed(localId: string): Promise<void> {
  await localDB.metrics.update(localId, { syncStatus: "failed" });
}
