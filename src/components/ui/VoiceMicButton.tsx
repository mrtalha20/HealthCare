"use client";

import { useVoiceInput } from "@/hooks/useVoiceInput";
import { Mic, MicOff, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface VoiceMicButtonProps {
  onConfirmed: (intent: { type: string; valuePrimary: number; valueSecondary: number | null; rawTranscript: string }) => void;
  lang?: string;
}

// Design notes (see /mnt/skills/public/frontend-design conventions):
// - Minimum 96px touch target — far above the 44px a11y minimum, because
//   the target user group includes people with motor impairments and
//   low vision who need a large, unmissable, unmissable-to-miss target.
// - Every state (idle/listening/processing/confirming/error) has both a
//   distinct color AND a distinct icon — never color alone, for colorblind
//   users.
// - The confirmation step is mandatory, not optional: never auto-save a
//   voice-parsed health value.
export function VoiceMicButton({ onConfirmed, lang = "en-US" }: VoiceMicButtonProps) {
  const { state, transcript, intent, errorMessage, isSupported, start, stop, reset } = useVoiceInput(lang);

  if (!isSupported) {
    return (
      <div role="alert" className="rounded-2xl border-2 border-gray-300 bg-gray-50 p-6 text-center text-lg">
        Voice input isn't available on this browser. Please use the manual entry form below.
      </div>
    );
  }

  const handleConfirm = () => {
    if (!intent?.type || intent.valuePrimary === null) return;
    onConfirmed({
      type: intent.type,
      valuePrimary: intent.valuePrimary,
      valueSecondary: intent.valueSecondary,
      rawTranscript: intent.rawTranscript,
    });
    reset();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        aria-pressed={state === "listening"}
        aria-label={state === "listening" ? "Stop listening" : "Tap to speak your health update"}
        onClick={state === "listening" ? stop : start}
        disabled={state === "processing"}
        className={`
          flex h-24 w-24 items-center justify-center rounded-full
          shadow-lg transition-colors focus-visible:outline focus-visible:outline-4
          focus-visible:outline-offset-4 focus-visible:outline-blue-600
          ${state === "listening" ? "bg-red-600 animate-pulse" : "bg-blue-700 hover:bg-blue-800"}
          disabled:opacity-60
        `}
      >
        {state === "listening" ? (
          <MicOff className="h-10 w-10 text-white" aria-hidden="true" />
        ) : state === "processing" ? (
          <Loader2 className="h-10 w-10 animate-spin text-white" aria-hidden="true" />
        ) : (
          <Mic className="h-10 w-10 text-white" aria-hidden="true" />
        )}
      </button>

      <p className="text-xl font-medium" aria-live="polite">
        {state === "idle" && "Tap to speak your health update"}
        {state === "listening" && (transcript || "Listening…")}
        {state === "processing" && "Got it, one moment…"}
      </p>

      {state === "confirming" && intent && (
        <div role="status" className="w-full max-w-sm rounded-2xl border-2 border-blue-200 bg-blue-50 p-5 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-blue-700" aria-hidden="true" />
          <p className="mb-4 text-lg">
            I heard: <strong>{intent.rawTranscript}</strong>
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={handleConfirm}
              className="rounded-xl bg-green-700 px-6 py-3 text-lg font-semibold text-white hover:bg-green-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-green-900"
            >
              Yes, save it
            </button>
            <button
              onClick={reset}
              className="rounded-xl border-2 border-gray-400 px-6 py-3 text-lg font-semibold text-gray-800 hover:bg-gray-100"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {state === "error" && errorMessage && (
        <div role="alert" className="flex max-w-sm items-start gap-2 rounded-2xl border-2 border-orange-300 bg-orange-50 p-4 text-lg">
          <AlertCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-orange-600" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
