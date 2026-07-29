import { PrismaClient, MetricType, MetricSource } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_THRESHOLDS } from "../src/lib/health/thresholds";

const db = new PrismaClient();

// Generates a normally-distributed random number using Box-Muller transform
function randNormal(mean: number, stddev: number): number {
  const u = 1 - Math.random();
  const v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return Math.round((mean + z * stddev) * 10) / 10;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(8 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 60));
  return d;
}

// Realistic 30-day reading schedule: patients don't log every day.
// Missing a few days is intentional — that's normal for real users.
function loggedDays(total: number, outOf: number): number[] {
  const all = Array.from({ length: outOf }, (_, i) => i);
  const shuffled = all.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, total).sort((a, b) => a - b);
}

async function main() {
  console.log("🌱 Seeding demo data…");

  // ── Clean previous seed data ──────────────────────────────────────────
  await db.auditLog.deleteMany({});
  await db.alert.deleteMany({});
  await db.caregiverLink.deleteMany({});
  await db.caregiverInvite.deleteMany({});
  await db.healthMetric.deleteMany({});
  await db.metricThreshold.deleteMany({});
  await db.profile.deleteMany({});
  await db.user.deleteMany({});

  const passwordHash = await bcrypt.hash("password123", 12);

  // ── Demo Patient ──────────────────────────────────────────────────────
  const patient = await db.user.create({
    data: {
      email: "margaret@example.com",
      passwordHash,
      role: "PATIENT",
      profile: {
        create: {
          displayName: "Margaret",
          language: "en",
          fontSizeScale: 1.3,
          highContrast: false,
          voiceOnlyMode: false,
          onboardingDone: true,
        },
      },
      thresholds: {
        create: (Object.keys(DEFAULT_THRESHOLDS) as MetricType[]).map((type) => {
          const r = DEFAULT_THRESHOLDS[type];
          return {
            type,
            lowMin: r.lowMin ?? null,
            normalMin: r.normalMin,
            normalMax: r.normalMax,
            highMax: r.highMax ?? null,
            source: "default",
          };
        }),
      },
    },
  });

  // ── Demo Caregiver ───────────────────────────────────────────────────
  const caregiver = await db.user.create({
    data: {
      email: "david@example.com",
      passwordHash,
      role: "CAREGIVER",
      profile: { create: { displayName: "David (son)", onboardingDone: true } },
    },
  });

  // ── Link them ────────────────────────────────────────────────────────
  await db.caregiverLink.create({
    data: {
      patientId: patient.id,
      caregiverId: caregiver.id,
      permissionLevel: "VIEW_AND_ALERTS",
      acceptedAt: new Date(),
    },
  });

  // ── 30 days of health readings ────────────────────────────────────────
  type MetricEntry = {
    type: MetricType;
    days: number[];
    generate: () => { valuePrimary: number; valueSecondary?: number; unit: string };
    source?: MetricSource;
  };

  const metricSchedules: MetricEntry[] = [
    {
      type: "BLOOD_PRESSURE",
      days: loggedDays(24, 30),
      generate: () => ({
        valuePrimary: randNormal(128, 8),   // slightly elevated — tells a story
        valueSecondary: randNormal(82, 5),
        unit: "mmHg",
      }),
    },
    {
      type: "BLOOD_SUGAR",
      days: loggedDays(20, 30),
      generate: () => ({
        valuePrimary: Math.max(70, randNormal(105, 12)),
        unit: "mg/dL",
      }),
    },
    {
      type: "HEART_RATE",
      days: loggedDays(18, 30),
      generate: () => ({
        valuePrimary: Math.max(55, randNormal(78, 8)),
        unit: "bpm",
      }),
      source: "DEVICE",
    },
    {
      type: "WEIGHT",
      days: loggedDays(12, 30),
      generate: () => ({
        valuePrimary: randNormal(156, 1.5),
        unit: "lb",
      }),
    },
    {
      type: "TEMPERATURE",
      days: loggedDays(8, 30),
      generate: () => ({
        valuePrimary: randNormal(98.4, 0.4),
        unit: "°F",
      }),
    },
    {
      type: "OXYGEN_SATURATION",
      days: loggedDays(14, 30),
      generate: () => ({
        valuePrimary: Math.min(100, Math.max(93, randNormal(97, 1.2))),
        unit: "%",
      }),
      source: "DEVICE",
    },
    {
      type: "MOOD",
      days: loggedDays(22, 30),
      generate: () => ({
        valuePrimary: Math.min(5, Math.max(1, Math.round(randNormal(3.5, 0.8)))),
        unit: "",
      }),
      source: "VOICE",
    },
    {
      type: "MEDICATION_TAKEN",
      days: loggedDays(26, 30),     // good adherence but a few misses
      generate: () => ({ valuePrimary: 1, unit: "" }),
      source: "VOICE",
    },
  ];

  const metricsToCreate: any[] = [];

  for (const schedule of metricSchedules) {
    for (const dayOffset of schedule.days) {
      const values = schedule.generate();
      metricsToCreate.push({
        userId: patient.id,
        type: schedule.type,
        valuePrimary: values.valuePrimary,
        valueSecondary: values.valueSecondary ?? null,
        unit: values.unit,
        source: schedule.source ?? (Math.random() > 0.6 ? "VOICE" : "MANUAL"),
        recordedAt: daysAgo(dayOffset),
      });
    }
  }

  await db.healthMetric.createMany({ data: metricsToCreate });

  // ── Seed a couple of realistic alerts ─────────────────────────────────
  // One high BP reading from 3 days ago — still unacknowledged
  const highBpReading = await db.healthMetric.findFirst({
    where: { userId: patient.id, type: "BLOOD_PRESSURE" },
    orderBy: { valuePrimary: "desc" },
  });

  if (highBpReading) {
    await db.alert.create({
      data: {
        userId: patient.id,
        metricId: highBpReading.id,
        severity: "WARNING",
        message:
          "Blood pressure is slightly high. Top number was higher than usual — worth keeping an eye on and mentioning at the next check-up.",
      },
    });
  }

  // One resolved alert (acknowledged) so the caregiver UI shows both states
  const oldReading = await db.healthMetric.findFirst({
    where: { userId: patient.id, type: "BLOOD_SUGAR" },
    orderBy: { recordedAt: "asc" },
  });

  if (oldReading) {
    await db.alert.create({
      data: {
        userId: patient.id,
        metricId: oldReading.id,
        severity: "INFO",
        message: "Blood sugar logged for the first time — baseline established.",
        acknowledgedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    });
  }

  // ── Audit log seed actions ─────────────────────────────────────────────
  await db.auditLog.createMany({
    data: [
      { userId: patient.id, action: "user.register", metadata: JSON.stringify({ role: "PATIENT" }) },
      { userId: caregiver.id, action: "user.register", metadata: JSON.stringify({ role: "CAREGIVER" }) },
      { userId: caregiver.id, action: "caregiver.link.create", targetId: patient.id },
    ],
  });

  console.log("✅ Seeded:");
  console.log("   Patient  → margaret@example.com  / password123");
  console.log("   Caregiver → david@example.com     / password123");
  console.log(`   ${metricsToCreate.length} health readings across 30 days`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
