"use client";

import { useCallback, useRef, useState } from "react";
import { VoiceRecognizer } from "@/lib/voice/speechRecognition";
import { parseVoiceIntent, ParsedIntent } from "@/lib/voice/intentParser";
import { speak } from "@/lib/voice/speechSynthesis";

export type VoiceInputState = "idle" | "listening" | "processing" | "confirming" | "error";

export function useVoiceInput(lang: string = "en-US") {
  const [state, setState] = useState<VoiceInputState>("idle");
  const [transcript, setTranscript] = useState("");
  const [intent, setIntent] = useState<ParsedIntent | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognizerRef = useRef<VoiceRecognizer | null>(null);

  if (!recognizerRef.current && typeof window !== "undefined") {
    recognizerRef.current = new VoiceRecognizer(lang);
  }

  const isSupported = recognizerRef.current?.isSupported() ?? false;

  const start = useCallback(() => {
    if (!recognizerRef.current?.isSupported()) {
      setErrorMessage("Voice input isn't supported on this browser. Please type instead.");
      setState("error");
      return;
    }
    setErrorMessage(null);
    setTranscript("");
    setIntent(null);
    setState("listening");

    recognizerRef.current.start(
      (text, isFinal) => {
        setTranscript(text);
        if (isFinal) {
          setState("processing");
          const parsed = parseVoiceIntent(text);
          setIntent(parsed);

          if (parsed.type && parsed.valuePrimary !== null) {
            setState("confirming");
            const readback = buildReadback(parsed);
            speak(readback, lang);
          } else {
            setErrorMessage("We couldn't quite understand that. Please try again, or type it in.");
            setState("error");
          }
        }
      },
      (error) => {
        setErrorMessage(error);
        setState("error");
      }
    );
  }, [lang]);

  const stop = useCallback(() => {
    recognizerRef.current?.stop();
    setState("idle");
  }, []);

  const reset = useCallback(() => {
    setState("idle");
    setTranscript("");
    setIntent(null);
    setErrorMessage(null);
  }, []);

  return { state, transcript, intent, errorMessage, isSupported, start, stop, reset };
}

function buildReadback(intent: ParsedIntent): string {
  if (intent.type === "BLOOD_PRESSURE" && intent.valueSecondary != null) {
    return `I heard: blood pressure ${intent.valuePrimary} over ${intent.valueSecondary}. Is that right?`;
  }
  return `I heard: ${intent.valuePrimary}. Is that right?`;
}
