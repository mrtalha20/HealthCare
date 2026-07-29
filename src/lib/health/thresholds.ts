// Default normal ranges, used until a clinician/user sets custom ones.
// Deliberately a plain lookup table, not a model call — predictable,
// auditable, and instant. This is the kind of thing that MUST be
// debuggable by reading code, not by guessing what an LLM will say.

import { MetricType } from "@prisma/client";

export interface ThresholdRange {
  lowMin?: number;
  normalMin: number;
  normalMax: number;
  highMax?: number;
  unit: string;
}

export const DEFAULT_THRESHOLDS: Record<MetricType, ThresholdRange> = {
  BLOOD_PRESSURE: { lowMin: 90, normalMin: 90, normalMax: 120, highMax: 130, unit: "mmHg" }, // systolic-based
  BLOOD_SUGAR: { lowMin: 70, normalMin: 70, normalMax: 99, highMax: 125, unit: "mg/dL" },
  WEIGHT: { normalMin: 0, normalMax: 999, unit: "lb" }, // weight thresholds are highly individual; trend-based, not absolute
  HEART_RATE: { lowMin: 60, normalMin: 60, normalMax: 100, highMax: 120, unit: "bpm" },
  TEMPERATURE: { lowMin: 95, normalMin: 97, normalMax: 99, highMax: 100.4, unit: "°F" },
  OXYGEN_SATURATION: { lowMin: 90, normalMin: 95, normalMax: 100, unit: "%" },
  MOOD: { normalMin: 1, normalMax: 5, unit: "scale" },
  MEDICATION_TAKEN: { normalMin: 0, normalMax: 1, unit: "boolean" },
};

export function getThresholdRange(type: MetricType): ThresholdRange {
  return DEFAULT_THRESHOLDS[type];
}
