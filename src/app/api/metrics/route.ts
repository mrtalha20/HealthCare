import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CreateMetricSchema } from "@/lib/validation/schemas";
import { interpretMetric } from "@/lib/health/plainLanguage";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id as string;

  const body = await req.json();
  const parsed = CreateMetricSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }
  const input = parsed.data;

  const metric = await db.healthMetric.create({
    data: {
      userId,
      type: input.type,
      valuePrimary: input.valuePrimary,
      valueSecondary: input.valueSecondary ?? null,
      unit: input.unit,
      source: input.source,
      rawVoiceTranscript: input.rawVoiceTranscript ?? null,
      recordedAt: input.recordedAt ?? new Date(),
    },
  });

  const interpretation = interpretMetric(input.type, input.valuePrimary, input.valueSecondary);

  // Audit log every write — required discipline for health data.
  await db.auditLog.create({
    data: { userId, action: "metric.create", targetId: metric.id, metadata: JSON.stringify({ type: input.type }) },
  });

  // Create an alert for elevated/high/low readings so caregivers see it.
  if (interpretation.severity === "high" || interpretation.severity === "low") {
    await db.alert.create({
      data: {
        userId,
        metricId: metric.id,
        severity: interpretation.severity === "high" ? "CRITICAL" : "WARNING",
        message: interpretation.explanation,
      },
    });
  }

  return NextResponse.json({ metric, interpretation }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id as string;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const limit = Number(searchParams.get("limit") ?? 30);

  const metrics = await db.healthMetric.findMany({
    where: { userId, ...(type ? { type: type as any } : {}) },
    orderBy: { recordedAt: "desc" },
    take: Math.min(limit, 100),
  });

  return NextResponse.json({ metrics });
}
