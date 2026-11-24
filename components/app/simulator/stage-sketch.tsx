"use client";

import dynamic from "next/dynamic";
import { ImagePlus, Minimize2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Switch } from "@/components/app/switch";
import { Button } from "@/components/button";
import { createStore } from "@/lib/local-store";
import { focusOn } from "@/lib/speech-logic";
import { useMediaQuery } from "@/hooks/use-media-query";
import { savePhoto, updateAttempt, usePhoto, type Attempt } from "@/lib/attempt";

const SketchCanvas = dynamic(() => import("./sketch-canvas"), {
  ssr: false,
  loading: () => (
    <div className="grid-paper absolute inset-0 grid place-items-center">
      <p className="app-small text-ink-2">Loading the canvas</p>
    </div>
  ),
});

/** Remembered across visits: whether the Sketch stage opens in focus mode. */
const sketchPrefs = createStore<{ focus?: boolean }>("ddg:sketch:v1", {});

async function compress(file: File) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

export function StageSketch({
  attempt,
  locked,
  clock,
  clockLabel,
  onFocusChange,
}: {
  attempt: Attempt;
  locked: boolean;
  /** Time left, shown in focus mode so the clock is never hidden */
  clock: string;
  clockLabel: string;
  onFocusChange: (on: boolean) => void;
}) {
  const desktop = useMediaQuery("(min-width: 900px)");
  const photo = usePhoto(attempt.id);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  // Small screens use the photo path (IA 6.6); the canvas is desktop-first.
  const kind = desktop ? attempt.sketchKind : "photo";

  // Focus mode: a full-screen canvas. On by default for the canvas on a large screen, then it remembers your choice.
  const saved = sketchPrefs.use().focus;
  const focus = focusOn(saved, kind === "canvas");
  useEffect(() => {
    onFocusChange(focus);
    document.body.style.overflow = focus ? "hidden" : "";
    return () => {
      onFocusChange(false);
      document.body.style.overflow = "";
    };
  }, [focus, onFocusChange]);

  async function onFile(file?: File) {
    if (!file || locked) return;
    setError(null);
    try {
      const url = await compress(file);
      if (!savePhoto(attempt.id, url)) {
        setError("There is not enough space on this device for that photo. Try a smaller one.");
        return;
      }
      updateAttempt(attempt.id, { sketchKind: "photo" });
    } catch {
      setError("That file could not be added. Try a JPG or PNG.");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4" hidden={focus}>
        <div>
          <h1 className="app-title">Sketch</h1>
          <p className="app-body mt-2 max-w-[34rem] text-ink-2">
            Sketch the key moment, not every screen. Label what each part is for.
          </p>
        </div>
        {desktop && kind === "canvas" && (
          <Switch label="Focus mode" checked={focus} onChange={(v) => sketchPrefs.set({ focus: v })} />
        )}
        {desktop && (
          <div
            role="tablist"
            aria-label="Sketch method"
            className="inline-flex rounded-pill border border-hairline bg-paper-raised p-1"
          >
            {(["canvas", "photo"] as const).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={attempt.sketchKind === k}
                disabled={locked}
                onClick={() => updateAttempt(attempt.id, { sketchKind: k })}
                className={`rounded-pill px-4 py-2 text-[14px] font-medium transition-colors duration-150 ${
                  attempt.sketchKind === k ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"
                }`}
              >
                {k === "canvas" ? "Draw" : "Upload a photo"}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={focus ? "" : "mt-6"}>
        {kind === "canvas" ? (
          <div
            className={
              focus
                ? "fixed inset-0 z-[45] overflow-hidden bg-paper"
                : "relative h-[max(28rem,calc(100svh-17rem))] overflow-hidden rounded-panel border border-hairline-strong"
            }
            role={focus ? "region" : undefined}
            aria-label={focus ? "Sketch canvas, focus mode" : undefined}
          >
            {focus && (
              <div className="absolute left-4 top-4 z-10 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => sketchPrefs.set({ focus: false })}
                  className="shadow-float inline-flex h-11 items-center gap-2 rounded-pill bg-paper-raised px-4 text-[15px] font-medium"
                >
                  <Minimize2 size={17} strokeWidth={1.5} aria-hidden />
                  Exit focus mode
                </button>
                {clock && (
                  <span className="shadow-float tabular rounded-pill bg-paper-raised px-4 py-2.5 text-[14px]">
                    <span className="font-semibold">{clock}</span>
                    <span className="ml-2 text-ink-2">{clockLabel}</span>
                  </span>
                )}
              </div>
            )}
            <SketchCanvas
              attemptId={attempt.id}
              locked={locked}
              onShapeCount={(n) =>
                n !== attempt.canvasShapes && updateAttempt(attempt.id, { canvasShapes: n })
              }
            />
          </div>
        ) : (
          <div>
            <input
              ref={input}
              id={inputId}
              type="file"
              accept="image/*"
              className="sr-only-text"
              disabled={locked}
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            {photo ? (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo}
                  alt="Your uploaded sketch"
                  className="max-h-[60svh] w-full rounded-panel border border-hairline bg-paper-raised object-contain"
                />
                <div className="mt-4 flex gap-3">
                  <Button variant="secondary" disabled={locked} onClick={() => input.current?.click()}>
                    Replace photo
                  </Button>
                  <Button variant="text" disabled={locked} onClick={() => savePhoto(attempt.id, null)}>
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <label
                htmlFor={inputId}
                className="grid-paper flex min-h-[18rem] cursor-pointer flex-col items-center justify-center gap-3 rounded-panel border border-dashed border-hairline-strong p-8 text-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
              >
                <ImagePlus size={28} strokeWidth={1.5} className="text-ink-2" aria-hidden />
                <span className="app-h">Upload a photo of your sketch</span>
                <span className="app-small max-w-[22rem] text-ink-2">
                  Paper and pen is fine. Take a photo on your phone and add it here.
                </span>
              </label>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="app-small mt-3 text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
