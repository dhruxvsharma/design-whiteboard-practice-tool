"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createStore } from "@/lib/local-store";
import { chooseVoice, englishVoices, speechErrorMessage, splitTranscript, type SpeakMode, type VoiceInfo } from "@/lib/speech-logic";

/** Voice settings, remembered on this device. */
export type VoicePrefs = { speak: SpeakMode; autoSend: boolean; voiceURI?: string };
export const voiceStore = createStore<VoicePrefs>("ddg:voice:v1", { speak: "voice", autoSend: true });

/* ------------------------------ Speech to text ------------------------------ */

type RecResult = { 0: { transcript: string }; isFinal: boolean; length: number };
type RecEvent = { results: ArrayLike<RecResult> };
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const noopSubscribe = () => () => {};

/**
 * Speech to text through the browser (Chrome, Edge and Safari). One utterance
 * at a time: tap to talk, and it ends on a pause. `onFinal` gets the text.
 */
export function useSpeechInput(onFinal: (text: string) => void) {
  const supported = useSyncExternalStore(noopSubscribe, () => Boolean(recognitionCtor()), () => false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const heard = useRef("");
  const cb = useRef(onFinal);
  useEffect(() => {
    cb.current = onFinal;
  });

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || rec.current) return;
    stopSpeaking(); // so the microphone does not hear the interviewer
    setError(null);
    heard.current = "";
    const r = new Ctor();
    r.lang = "en-US";
    r.continuous = false;
    r.interimResults = true;
    r.onresult = (e) => {
      const parts = Array.from(e.results).map((x) => ({ transcript: x[0].transcript, isFinal: x.isFinal }));
      const { finalText, interimText } = splitTranscript(parts);
      heard.current = finalText;
      setInterim([finalText, interimText].filter(Boolean).join(" "));
    };
    r.onerror = (e) => {
      const m = speechErrorMessage(e.error);
      if (m) setError(m);
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
      setInterim("");
      const text = heard.current.trim();
      heard.current = "";
      if (text) cb.current(text);
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
      setError(speechErrorMessage("other"));
    }
  }, []);

  const stop = useCallback(() => rec.current?.stop(), []);
  useEffect(() => () => rec.current?.abort(), []);

  return { supported, listening, interim, error, start, stop, clearError: () => setError(null) };
}

/* ------------------------------ Text to speech ------------------------------ */

let voiceCache: VoiceInfo[] | null = null;
const voiceListeners = new Set<() => void>();

function readVoices(): VoiceInfo[] {
  return window.speechSynthesis.getVoices().map((v) => ({ name: v.name, lang: v.lang, voiceURI: v.voiceURI, default: v.default }));
}

function voiceSnapshot(): VoiceInfo[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  if (voiceCache === null) {
    voiceCache = readVoices();
    // Voices load after the page does in most browsers.
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      voiceCache = readVoices();
      voiceListeners.forEach((l) => l());
    });
  }
  return voiceCache;
}

const EMPTY_VOICES: VoiceInfo[] = [];

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Text to speech through the browser. Answers are short, so no chunking is needed. */
export function useSpeechOutput() {
  const supported = useSyncExternalStore(noopSubscribe, () => typeof window !== "undefined" && "speechSynthesis" in window, () => false);
  const voices = useSyncExternalStore(
    (cb) => {
      voiceListeners.add(cb);
      return () => voiceListeners.delete(cb);
    },
    voiceSnapshot,
    () => EMPTY_VOICES,
  );
  const [speaking, setSpeaking] = useState(false);

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const pick = chooseVoice(voiceSnapshot(), voiceStore.get().voiceURI);
    if (pick) {
      const real = window.speechSynthesis.getVoices().find((v) => v.voiceURI === pick.voiceURI);
      if (real) u.voice = real;
      u.lang = pick.lang;
    } else {
      u.lang = "en-US";
    }
    u.onstart = () => setSpeaking(true);
    u.onend = u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, []);

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);
  useEffect(() => () => stopSpeaking(), []);

  return { supported, speaking, voices: englishVoices(voices), speak, stop };
}
