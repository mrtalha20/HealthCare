// Converts a raw health value into the plain-language explanation a
// non-tech-savvy patient actually needs. Every string here should pass
// the "read it aloud to your grandmother" test: short sentences, no
// jargon, no numbers-only output.

import { MetricType } from "@prisma/client";
import { getThresholdRange } from "./thresholds";

export type Severity = "low" | "normal" | "elevated" | "high" | "unknown";

export interface Interpretation {
  severity: Severity;
  headline: string;       // shown big, on the card
  explanation: string;    // one plain sentence, also used for TTS readback
  colorToken: "green" | "yellow" | "orange" | "red" | "gray";
}

const METRIC_LABELS: Record<MetricType, string> = {
  BLOOD_PRESSURE: "blood pressure",
  BLOOD_SUGAR: "blood sugar",
  WEIGHT: "weight",
  HEART_RATE: "heart rate",
  TEMPERATURE: "temperature",
  OXYGEN_SATURATION: "oxygen level",
  MOOD: "mood",
  MEDICATION_TAKEN: "medication",
};

export function interpretMetric(
  type: MetricType,
  valuePrimary: number,
  valueSecondary?: number | null
): Interpretation {
  const range = getThresholdRange(type);
  const label = METRIC_LABELS[type];

  // Special cases that aren't "is it in a numeric range"
  if (type === "MEDICATION_TAKEN") {
    return valuePrimary === 1
      ? { severity: "normal", headline: "Medication taken", explanation: "You marked your medication as taken today.", colorToken: "green" }
      : { severity: "unknown", headline: "Not yet marked", explanation: "You haven't marked today's medication as taken.", colorToken: "gray" };
  }

  if (type === "MOOD") {
    if (valuePrimary <= 2) return { severity: "low", headline: "Feeling low", explanation: "You reported feeling low today. Consider reaching out to someone you trust.", colorToken: "yellow" };
    if (valuePrimary >= 4) return { severity: "normal", headline: "Feeling good", explanation: "You reported feeling good today.", colorToken: "green" };
    return { severity: "normal", headline: "Feeling okay", explanation: "You reported feeling okay today.", colorToken: "gray" };
  }

  // Numeric range based metrics
  const value = valuePrimary;

  if (range.lowMin !== undefined && value < range.lowMin) {
    return {
      severity: "low",
      headline: `${capitalize(label)} is low`,
      explanation: `Your ${label} is a little low${secondarySuffix(type, valueSecondary)}. This can sometimes make you feel dizzy or tired.`,
      colorToken: "yellow",
    };
  }

  if (value <= range.normalMax) {
    return {
      severity: "normal",
      headline: `${capitalize(label)} looks normal`,
      explanation: `Your ${label} is within the normal range${secondarySuffix(type, valueSecondary)}. Nice work keeping track.`,
      colorToken: "green",
    };
  }

  if (range.highMax !== undefined && value <= range.highMax) {
    return {
      severity: "elevated",
      headline: `${capitalize(label)} is slightly high`,
      explanation: `Your ${label} is a bit higher than usual${secondarySuffix(type, valueSecondary)}. It's worth keeping an eye on, and mentioning at your next check-up.`,
      colorToken: "orange",
    };
  }

  return {
    severity: "high",
    headline: `${capitalize(label)} is high`,
    explanation: `Your ${label} is high${secondarySuffix(type, valueSecondary)}. If you feel unwell, please contact your doctor or a caregiver.`,
    colorToken: "red",
  };
}

function secondarySuffix(type: MetricType, valueSecondary?: number | null): string {
  if (type === "BLOOD_PRESSURE" && valueSecondary != null) {
    return ` (top number matters most here)`;
  }
  return "";
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
