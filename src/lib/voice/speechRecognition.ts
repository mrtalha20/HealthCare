// Thin wrapper around the Web Speech API. Kept deliberately simple and
// isolated so the rest of the app never touches `window.SpeechRecognition`
// directly — makes it trivial to swap in a different engine later.

type RecognitionResultHandler = (transcript: string, isFinal: boolean) => void;
type RecognitionErrorHandler = (error: string) => void;

export class VoiceRecognizer {
  private recognition: any | null = null;
  private listening = false;

  constructor(private lang: string = "en-US") {
    if (typeof window === "undefined") return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return; // isSupported() will report false
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.lang = this.lang;
  }

  isSupported(): boolean {
    return this.recognition !== null;
  }

  start(onResult: RecognitionResultHandler, onError: RecognitionErrorHandler) {
    if (!this.recognition || this.listening) return;
    this.listening = true;

    this.recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript;
      onResult(transcript, result.isFinal);
    };

    this.recognition.onerror = (event: any) => {
      this.listening = false;
      // Map raw error codes to plain-language reasons the UI can show.
      const friendly: Record<string, string> = {
        "no-speech": "We didn't hear anything. Please try again.",
        "audio-capture": "We couldn't access your microphone.",
        "not-allowed": "Microphone access was blocked. Please allow it in your browser settings.",
        network: "There was a connection problem. Please try again.",
      };
      onError(friendly[event.error] ?? "Something went wrong with voice input. Please try again.");
    };

    this.recognition.onend = () => {
      this.listening = false;
    };

    this.recognition.start();
  }

  stop() {
    this.recognition?.stop();
    this.listening = false;
  }

  isListening() {
    return this.listening;
  }
}
