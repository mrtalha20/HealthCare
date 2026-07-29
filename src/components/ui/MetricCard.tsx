"use client";

import { interpretMetric, Interpretation } from "@/lib/health/plainLanguage";
import { MetricType } from "@prisma/client";
import { Volume2 } from "lucide-react";
import { speak } from "@/lib/voice/speechSynthesis";

interface MetricCardProps {
  type: MetricType;
  label: string;
  valuePrimary: number;
  valueSecondary?: number | null;
  unit: string;
  recordedAt: string;
}

const COLOR_CLASSES: Record<Interpretation["colorToken"], string> = {
  green: "border-green-300 bg-green-50",
  yellow: "border-yellow-300 bg-yellow-50",
  orange: "border-orange-300 bg-orange-50",
  red: "border-red-300 bg-red-50",
  gray: "border-gray-300 bg-gray-50",
};

// One metric per card, plain sentence first, raw numbers second — the
// opposite priority order of a typical "data dashboard". This directly
// targets the usability failure mode described in the brief: charts and
// raw numbers are the #1 reason non-technical patients give up.
export function MetricCard({ type, label, valuePrimary, valueSecondary, unit, recordedAt }: MetricCardProps) {
  const interpretation = interpretMetric(type, valuePrimary, valueSecondary);
  const displayValue = valueSecondary != null ? `${valuePrimary}/${valueSecondary}` : `${valuePrimary}`;

  return (
    <div className={`rounded-2xl border-2 p-6 ${COLOR_CLASSES[interpretation.colorToken]}`}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-700">{label}</h3>
          <p className="mt-1 text-3xl font-bold">
            {displayValue} <span className="text-lg font-normal text-gray-600">{unit}</span>
          </p>
        </div>
        <button
          aria-label={`Read ${label} explanation aloud`}
          onClick={() => speak(interpretation.explanation)}
          className="rounded-full p-2 hover:bg-white/60 focus-visible:outline focus-visible:outline-4 focus-visible:outline-blue-600"
        >
          <Volume2 className="h-6 w-6 text-gray-700" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-4 text-xl font-medium">{interpretation.headline}</p>
      <p className="mt-1 text-base text-gray-700">{interpretation.explanation}</p>

      <p className="mt-4 text-sm text-gray-500">
        Last updated {new Date(recordedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
      </p>
    </div>
  );
}