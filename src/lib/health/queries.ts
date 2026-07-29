import { db } from "@/lib/db";
import { MetricType } from "@prisma/client";
import { TRACKED_METRIC_TYPES } from "@/lib/health/metricMeta";

export interface LatestReading {
  type: MetricType;
  valuePrimary: number;
  valueSecondary: number | null;
  unit: string;
  recordedAt: Date;
}

export interface HistoryEntry {
  id: string;
  type: MetricType;
  valuePrimary: number;
  valueSecondary: number | null;
  unit: string;
  source: string;
  recordedAt: Date;
}

export async function getMetricHistory(
  userId: string,
  type?: MetricType,
  limit: number = 50
): Promise<HistoryEntry[]> {
  const entries = await db.healthMetric.findMany({
    where: { userId, ...(type ? { type } : {}) },
    orderBy: { recordedAt: "desc" },
    take: limit,
  });

  return entries.map((e) => ({
    id: e.id,
    type: e.type,
    valuePrimary: e.valuePrimary,
    valueSecondary: e.valueSecondary,
    unit: e.unit,
    source: e.source,
    recordedAt: e.recordedAt,
  }));
}

// SQLite doesn't have an efficient native DISTINCT ON like Postgres, so we
// fetch the most recent N per type with separate small queries. At this
// data scale (a handful of metric types, one user at a time) this is
// simpler and fast enough — premature query optimization here would just
// add complexity for no real benefit.
export async function getLatestReadingsForUser(userId: string): Promise<LatestReading[]> {
  const results = await Promise.all(
    TRACKED_METRIC_TYPES.map((type) =>
      db.healthMetric.findFirst({
        where: { userId, type },
        orderBy: { recordedAt: "desc" },
      })
    )
  );

  return results
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => ({
      type: r.type,
      valuePrimary: r.valuePrimary,
      valueSecondary: r.valueSecondary,
      unit: r.unit,
      recordedAt: r.recordedAt,
    }));
}
