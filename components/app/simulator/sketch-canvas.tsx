"use client";

import { useCallback, useEffect, useRef } from "react";
import { Tldraw, type Editor, type TLComponents } from "tldraw";
import "tldraw/tldraw.css";
import { getAssetUrls } from "@tldraw/assets/selfHosted";
import { saveThumb } from "@/lib/attempt";

// Icons and fonts are self-hosted in /public/tldraw-assets so the canvas works offline.
const assetUrls = getAssetUrls({ baseUrl: "/tldraw-assets" });

// A quieter canvas: only drawing tools, no menus we do not need.
const components: TLComponents = {
  PageMenu: null,
  MainMenu: null,
  HelpMenu: null,
  DebugMenu: null,
  DebugPanel: null,
  SharePanel: null,
  MenuPanel: null,
  TopPanel: null,
};

function toDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

/**
 * The sketch canvas (WB-3). The drawing persists itself in IndexedDB under the
 * Attempt's key, so refresh, resume and offline all keep it (WB-5).
 */
export default function SketchCanvas({
  attemptId,
  locked,
  onShapeCount,
}: {
  attemptId: string;
  locked: boolean;
  onShapeCount: (n: number) => void;
}) {
  const editorRef = useRef<Editor | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const snapshot = useCallback(
    (editor: Editor) => {
      const ids = [...editor.getCurrentPageShapeIds()];
      onShapeCount(ids.length);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(async () => {
        if (!ids.length) return;
        try {
          const { blob } = await editor.toImage(ids, {
            format: "jpeg",
            background: true,
            scale: 0.75,
            padding: 24,
          });
          saveThumb(attemptId, await toDataUrl(blob));
        } catch {
          // The thumbnail is a convenience for the summary page. Safe to skip.
        }
      }, 1200);
    },
    [attemptId, onShapeCount],
  );

  useEffect(() => {
    editorRef.current?.updateInstanceState({ isReadonly: locked });
  }, [locked]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="absolute inset-0">
      <Tldraw
        persistenceKey={`ddg-sketch-${attemptId}`}
        assetUrls={assetUrls}
        components={components}
        onMount={(editor) => {
          editorRef.current = editor;
          editor.updateInstanceState({ isGridMode: true, isReadonly: locked });
          snapshot(editor);
          editor.store.listen(() => snapshot(editor), { scope: "document", source: "user" });
        }}
      />
    </div>
  );
}
