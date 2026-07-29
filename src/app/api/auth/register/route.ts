import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { DEFAULT_THRESHOLDS } from "@/lib/health/thresholds";
import { MetricType } from "@prisma/client";

const RegisterSchema = z.object({
  identifier: z.string().min(3), // email or phone
  password: z.string().min(8, "Password must be at least 8 characters"),
  displayName: z.string().min(1).max(100),
  role: z.enum(["PATIENT", "CAREGIVER"]).default("PATIENT"),
  language: z.string().default("en"),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }
  const { identifier, password, displayName, role, language } = parsed.data;

  const isEmail = identifier.includes("@");
  const existing = await db.user.findFirst({
    where: isEmail ? { email: identifier } : { phone: identifier },
  });
  if (existing) {
    return NextResponse.json({ error: "An account with that email or phone already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await db.user.create({
    data: {
      email: isEmail ? identifier : undefined,
      phone: isEmail ? undefined : identifier,
      passwordHash,
      role,
      profile: {
        create: { displayName, language },
      },
      // Seed sensible default thresholds for every metric type so the
      // dashboard has something to interpret against from day one.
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
    include: { profile: true },
  });

  return NextResponse.json({ id: user.id, email: user.email, phone: user.phone }, { status: 201 });
}
