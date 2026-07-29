import { z } from "zod";

export const MetricTypeEnum = z.enum([
  "BLOOD_PRESSURE",
  "BLOOD_SUGAR",
  "WEIGHT",
  "HEART_RATE",
  "MOOD",
  "MEDICATION_TAKEN",
  "TEMPERATURE",
  "OXYGEN_SATURATION",
]);

export const CreateMetricSchema = z.object({
  type: MetricTypeEnum,
  valuePrimary: z.number().finite(),
  valueSecondary: z.number().finite().nullable().optional(),
  unit: z.string().min(1).max(20),
  source: z.enum(["VOICE", "MANUAL", "DEVICE"]).default("MANUAL"),
  rawVoiceTranscript: z.string().max(500).nullable().optional(),
  recordedAt: z.coerce.date().optional(),
});

export const VoiceParseRequestSchema = z.object({
  transcript: z.string().min(1).max(500),
});

export const CaregiverLinkSchema = z.object({
  inviteCode: z.string().min(4).max(20),
});

export type CreateMetricInput = z.infer<typeof CreateMetricSchema>;
