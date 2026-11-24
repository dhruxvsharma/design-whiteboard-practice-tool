"use client";

import { Switch } from "@/components/app/switch";
import { useSpeechOutput, voiceStore } from "@/lib/speech";
import type { SpeakMode } from "@/lib/speech-logic";

const select = "app-body h-11 w-full rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink";

/** Voice settings: when to read answers aloud, which voice, and whether speaking sends. */
export function VoiceSettings() {
  const prefs = voiceStore.use();
  const out = useSpeechOutput();
  const patch = (p: Partial<typeof prefs>) => voiceStore.set((s) => ({ ...s, ...p }));
  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="vs-speak" className="app-small block text-ink-2">Read answers aloud</label>
        <select id="vs-speak" value={prefs.speak} disabled={!out.supported} onChange={(e) => patch({ speak: e.target.value as SpeakMode })} className={`${select} mt-1`}>
          <option value="voice">When I ask by voice</option>
          <option value="always">Always</option>
          <option value="off">Never</option>
        </select>
        {!out.supported && <p className="app-small mt-1 text-ink-2">Reading aloud is not supported in this browser.</p>}
      </div>
      {out.voices.length > 1 && (
        <div>
          <label htmlFor="vs-voice" className="app-small block text-ink-2">Voice</label>
          <select id="vs-voice" value={prefs.voiceURI ?? ""} onChange={(e) => patch({ voiceURI: e.target.value || undefined })} className={`${select} mt-1`}>
            <option value="">Browser default</option>
            {out.voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
          </select>
        </div>
      )}
      <Switch label="Send when I stop speaking" checked={prefs.autoSend} onChange={(v) => patch({ autoSend: v })} />
      {out.supported && (
        <button type="button" onClick={() => out.speak("This is how the interviewer will sound.")} className="app-small w-fit font-medium underline underline-offset-4">
          Hear a sample
        </button>
      )}
    </div>
  );
}
