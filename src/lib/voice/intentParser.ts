// Rule-based intent parser for voice input. We deliberately AVOID calling
// an LLM/NLP API here for the MVP: this needs to be 100% predictable,
// offline-capable, free to run, and debuggable by reading the code.
// If accuracy becomes a real problem after user testing, upgrade the
// matching logic — but exhaust rule-based approaches first.

import { MetricType } from "@prisma/client";

export interface ParsedIntent {
  type: MetricType | null;
  valuePrimary: number | null;
  valueSecondary: number | null;
  confidence: "high" | "medium" | "low";
  rawTranscript: string;
}

interface MetricPattern {
  type: MetricType;
  keywords: string[];
}

const PATTERNS: MetricPattern[] = [
  { type: "BLOOD_PRESSURE", keywords: ["blood pressure", "bp"] },
  { type: "BLOOD_SUGAR", keywords: ["blood sugar", "glucose", "sugar level"] },
  { type: "WEIGHT", keywords: ["weight", "weigh"] },
  { type: "HEART_RATE", keywords: ["heart rate", "pulse"] },
  { type: "TEMPERATURE", keywords: ["temperature", "fever", "temp"] },
  { type: "OXYGEN_SATURATION", keywords: ["oxygen", "o2", "spo2", "saturation"] },
  { type: "MOOD", keywords: ["mood", "feeling", "feel"] },
  { type: "MEDICATION_TAKEN", keywords: ["medication", "medicine", "pills", "meds"] },
];

// Converts spoken number words to digits (Web Speech API often returns
// digits already, but handles cases like "one thirty over eighty").
const WORD_NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};

function wordsToNumber(text: string): number | null {
  const directMatch = text.match(/\d+(\.\d+)?/);
  if (directMatch) return parseFloat(directMatch[0]);

  const tokens = text.toLowerCase().split(/\s+/);
  let total = 0;
  let found = false;
  for (const token of tokens) {
    if (token in WORD_NUMBERS) {
      const val = WORD_NUMBERS[token];
      if (val === 100) total *= 100;
      else total += val;
      found = true;
    }
  }
  return found ? total : null;
}

export function parseVoiceIntent(transcript: string): ParsedIntent {
  const normalized = transcript.toLowerCase().trim();

  let matchedType: MetricType | null = null;
  for (const pattern of PATTERNS) {
    if (pattern.keywords.some((kw) => normalized.includes(kw))) {
      matchedType = pattern.type;
      break;
    }
  }

  if (!matchedType) {
    return { type: null, valuePrimary: null, valueSecondary: null, confidence: "low", rawTranscript: transcript };
  }

  // Medication is boolean: "yes"/"taken"/"done" -> 1, "no"/"not yet" -> 0
  if (matchedType === "MEDICATION_TAKEN") {
    const positive = /\b(yes|taken|done|took)\b/.test(normalized);
    const negative = /\b(no|not yet|haven't|skip)\b/.test(normalized);
    return {
      type: matchedType,
      valuePrimary: positive ? 1 : negative ? 0 : null,
      valueSecondary: null,
      confidence: positive || negative ? "high" : "low",
      rawTranscript: transcript,
    };
  }

  // Blood pressure: look for "X over Y" pattern specifically
  if (matchedType === "BLOOD_PRESSURE") {
    const overMatch = normalized.match(/(\d+)\s*(over|\/)\s*(\d+)/);
    if (overMatch) {
      return {
        type: matchedType,
        valuePrimary: parseFloat(overMatch[1]),
        valueSecondary: parseFloat(overMatch[3]),
        confidence: "high",
        rawTranscript: transcript,
      };
    }
    // Fallback: try word-based "one thirty over eighty"
    const parts = normalized.split(/\bover\b/);
    if (parts.length === 2) {
      const top = wordsToNumber(parts[0]);
      const bottom = wordsToNumber(parts[1]);
      if (top && bottom) {
        return { type: matchedType, valuePrimary: top, valueSecondary: bottom, confidence: "medium", rawTranscript: transcript };
      }
    }
    return { type: matchedType, valuePrimary: null, valueSecondary: null, confidence: "low", rawTranscript: transcript };
  }

  // Mood: words to a 1-5 scale
  if (matchedType === "MOOD") {
    if (/\b(great|good|happy|well)\b/.test(normalized)) return { type: matchedType, valuePrimary: 4, valueSecondary: null, confidence: "high", rawTranscript: transcript };
    if (/\b(bad|sad|low|down|terrible)\b/.test(normalized)) return { type: matchedType, valuePrimary: 2, valueSecondary: null, confidence: "high", rawTranscript: transcript };
    if (/\b(okay|ok|fine|alright)\b/.test(normalized)) return { type: matchedType, valuePrimary: 3, valueSecondary: null, confidence: "high", rawTranscript: transcript };
    return { type: matchedType, valuePrimary: null, valueSecondary: null, confidence: "low", rawTranscript: transcript };
  }

  // Default: single numeric value
  const value = wordsToNumber(normalized);
  return {
    type: matchedType,
    valuePrimary: value,
    valueSecondary: null,
    confidence: value !== null ? "high" : "low",
    rawTranscript: transcript,
  };
}
