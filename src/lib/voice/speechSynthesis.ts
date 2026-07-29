// Speaks confirmations back to the patient. This isn't a nice-to-have —
// without audio readback, a misheard voice entry could silently save
// wrong health data with no way for a low-vision user to catch it.

export function speak(text: string, lang: string = "en-US"): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel(); // don't stack overlapping utterances
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.95; // slightly slower than default — easier to follow
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}
