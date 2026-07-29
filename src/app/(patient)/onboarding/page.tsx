"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { speak } from "@/lib/voice/speechSynthesis";

// Three short steps, one decision each — not a settings page with twelve
// toggles. Each question is read aloud automatically for voice-only users
// who may not be able to read the screen at all.
const STEPS = [
  {
    key: "fontSizeScale" as const,
    question: "How would you like text to look?",
    spoken: "How would you like text to look? Choose normal, large, or extra large.",
    options: [
      { value: 1.0, label: "Normal" },
      { value: 1.3, label: "Large" },
      { value: 1.6, label: "Extra Large" },
    ],
  },
  {
    key: "highContrast" as const,
    question: "Would high-contrast colors help you see the screen better?",
    spoken: "Would high contrast colors help you see the screen better?",
    options: [
      { value: true, label: "Yes, please" },
      { value: false, label: "No, this is fine" },
    ],
  },
  {
    key: "voiceOnlyMode" as const,
    question: "Would you prefer to use voice for everything, instead of typing?",
    spoken: "Would you prefer to use voice for everything, instead of typing?",
    options: [
      { value: true, label: "Yes, voice only" },
      { value: false, label: "No, let me type too" },
    ],
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | boolean>>({});
  const [saving, setSaving] = useState(false);

  const step = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;

  async function selectAnswer(value: number | boolean) {
    const updated = { ...answers, [step.key]: value };
    setAnswers(updated);

    if (isLastStep) {
      setSaving(true);
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...updated, onboardingDone: true }),
      });
      setSaving(false);
      router.push("/dashboard");
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8 flex justify-center gap-2" aria-hidden="true">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-2 w-8 rounded-full ${i <= stepIndex ? "bg-blue-700" : "bg-gray-200"}`} />
        ))}
      </div>

      <h1 className="mb-2 text-center text-2xl font-bold">{step.question}</h1>
      <button
        type="button"
        onClick={() => speak(step.spoken)}
        className="mx-auto mb-8 text-base font-medium text-blue-700 underline"
      >
        🔊 Read this aloud
      </button>

      <div className="flex flex-col gap-4">
        {step.options.map((opt) => (
          <BigButton
            key={String(opt.value)}
            variant="secondary"
            disabled={saving}
            onClick={() => selectAnswer(opt.value)}
            className="w-full text-xl"
          >
            {opt.label}
          </BigButton>
        ))}
      </div>

      <p className="mt-8 text-center text-base text-gray-500">
        You can change any of this later in Settings.
      </p>
    </main>
  );
}
