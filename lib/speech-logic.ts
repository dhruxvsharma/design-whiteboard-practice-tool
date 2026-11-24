/**
 * Pure rules for voice in the Whiteboard Simulator: when to read answers
 * aloud, how to turn recognition results into text, which voice to use, and
 * what to say when the browser refuses. No browser APIs in here.
 */
export type SpeakMode = "voice" | "always" | "off";

/** "voice" reads an answer aloud only when the question was spoken. */
export function shouldSpeak(mode: SpeakMode, viaVoice: boolean): boolean {
  return mode === "always" || (mode === "voice" && viaVoice);
}

export function speechErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser settings, or type your question.";
    case "no-speech":
      return "I did not hear anything. Tap the microphone and try again.";
    case "audio-capture":
      return "No microphone was found. Check that one is connected, or type your question.";
    case "network":
      return "Speech recognition needs an internet connection. You can type your question instead.";
    case "aborted":
      return "";
    default:
      return "Speech recognition stopped. You can try again or type your question.";
  }
}

/** Recognition results become confirmed text and text still being recognized. */
export function splitTranscript(results: readonly { transcript: string; isFinal: boolean }[]): { finalText: string; interimText: string } {
  let finalText = "";
  let interimText = "";
  for (const r of results) {
    if (r.isFinal) finalText += r.transcript;
    else interimText += r.transcript;
  }
  return { finalText: finalText.trim(), interimText: interimText.trim() };
}

export type VoiceInfo = { name: string; lang: string; voiceURI: string; default?: boolean };

export const englishVoices = (all: readonly VoiceInfo[]): VoiceInfo[] =>
  all.filter((v) => v.lang.toLowerCase().startsWith("en"));

/** The saved voice if it still exists, else the browser's default English voice, else the first one. */
export function chooseVoice(all: readonly VoiceInfo[], uri?: string): VoiceInfo | undefined {
  const en = englishVoices(all);
  return en.find((v) => v.voiceURI === uri) ?? en.find((v) => v.default) ?? en[0];
}

/** The Sketch stage opens in focus mode on a large screen unless the learner has chosen otherwise. */
export function focusOn(saved: boolean | undefined, canvasVisible: boolean): boolean {
  return canvasVisible && (saved ?? true);
}
