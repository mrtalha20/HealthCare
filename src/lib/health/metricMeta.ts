import { MetricType } from "@prisma/client";

export interface MetricMeta {
  label: string;
  unit: string;
  hasSecondary: boolean; // e.g. blood pressure has systolic/diastolic
  secondaryLabel?: string;
  inputType: "number" | "select";
  options?: { value: number; label: string }[];
}

export const METRIC_META: Record<MetricType, MetricMeta> = {
  BLOOD_PRESSURE: { label: "Blood Pressure", unit: "mmHg", hasSecondary: true, secondaryLabel: "Diastolic", inputType: "number" },
  BLOOD_SUGAR: { label: "Blood Sugar", unit: "mg/dL", hasSecondary: false, inputType: "number" },
  WEIGHT: { label: "Weight", unit: "lb", hasSecondary: false, inputType: "number" },
  HEART_RATE: { label: "Heart Rate", unit: "bpm", hasSecondary: false, inputType: "number" },
  TEMPERATURE: { label: "Temperature", unit: "°F", hasSecondary: false, inputType: "number" },
  OXYGEN_SATURATION: { label: "Oxygen Level", unit: "%", hasSecondary: false, inputType: "number" },
  MOOD: {
    label: "Mood",
    unit: "",
    hasSecondary: false,
    inputType: "select",
    options: [
      { value: 1, label: "Very low" },
      { value: 2, label: "Low" },
      { value: 3, label: "Okay" },
      { value: 4, label: "Good" },
      { value: 5, label: "Great" },
    ],
  },
  MEDICATION_TAKEN: {
    label: "Medication",
    unit: "",
    hasSecondary: false,
    inputType: "select",
    options: [
      { value: 1, label: "Taken" },
      { value: 0, label: "Not yet" },
    ],
  },
};

export const TRACKED_METRIC_TYPES: MetricType[] = [
  "BLOOD_PRESSURE",
  "BLOOD_SUGAR",
  "HEART_RATE",
  "WEIGHT",
  "OXYGEN_SATURATION",
  "TEMPERATURE",
  "MOOD",
  "MEDICATION_TAKEN",
];
