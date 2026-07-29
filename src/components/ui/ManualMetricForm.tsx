"use client";

import { useState, FormEvent } from "react";
import { MetricType } from "@prisma/client";
import { METRIC_META, TRACKED_METRIC_TYPES } from "@/lib/health/metricMeta";
import { BigButton } from "@/components/ui/BigButton";

interface ManualMetricFormProps {
  onSubmit: (entry: { type: MetricType; valuePrimary: number; valueSecondary: number | null }) => Promise<void>;
}

export function ManualMetricForm({ onSubmit }: ManualMetricFormProps) {
  const [type, setType] = useState<MetricType>("BLOOD_PRESSURE");
  const [primary, setPrimary] = useState("");
  const [secondary, setSecondary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = METRIC_META[type];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const primaryNum = parseFloat(primary);
    if (meta.inputType === "number" && Number.isNaN(primaryNum)) {
      setError("Please enter a number.");
      return;
    }
    if (meta.hasSecondary && secondary === "") {
      setError(`Please enter the ${meta.secondaryLabel?.toLowerCase()} too.`);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        type,
        valuePrimary: meta.inputType === "select" ? Number(primary) : primaryNum,
        valueSecondary: meta.hasSecondary ? parseFloat(secondary) : null,
      });
      setPrimary("");
      setSecondary("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-2xl border-2 border-gray-200 bg-white p-6" noValidate>
      <div>
        <label htmlFor="metric-type" className="mb-2 block text-lg font-medium">
          What are you logging?
        </label>
        <select
          id="metric-type"
          value={type}
          onChange={(e) => {
            setType(e.target.value as MetricType);
            setPrimary("");
            setSecondary("");
          }}
          className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg"
        >
          {TRACKED_METRIC_TYPES.map((t) => (
            <option key={t} value={t}>
              {METRIC_META[t].label}
            </option>
          ))}
        </select>
      </div>

      {meta.inputType === "select" ? (
        <div>
          <label htmlFor="value-select" className="mb-2 block text-lg font-medium">
            {meta.label}
          </label>
          <select
            id="value-select"
            value={primary}
            onChange={(e) => setPrimary(e.target.value)}
            required
            className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg"
          >
            <option value="" disabled>
              Choose one
            </option>
            {meta.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="flex gap-4">
          <div className="flex-1">
            <label htmlFor="value-primary" className="mb-2 block text-lg font-medium">
              {meta.hasSecondary ? "Systolic (top number)" : meta.label}
            </label>
            <input
              id="value-primary"
              type="number"
              inputMode="decimal"
              required
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
              className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg"
            />
          </div>
          {meta.hasSecondary && (
            <div className="flex-1">
              <label htmlFor="value-secondary" className="mb-2 block text-lg font-medium">
                {meta.secondaryLabel}
              </label>
              <input
                id="value-secondary"
                type="number"
                inputMode="decimal"
                required
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
                className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg"
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-base text-red-800">
          {error}
        </p>
      )}

      <BigButton type="submit" disabled={submitting} className="w-full">
        {submitting ? "Saving…" : "Save"}
      </BigButton>
    </form>
  );
}
