"use client";

/**
 * Everything the app keeps lives on this device under keys that start with
 * "ddg:", plus the sketch canvases tldraw stores in IndexedDB. Export and
 * delete work on exactly that, so "your data" means all of it (PRD AC-6).
 */
const PREFIX = "ddg:";

export function exportAll(): { exportedAt: string; data: Record<string, unknown> } {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(PREFIX)) continue;
    const raw = localStorage.getItem(k) ?? "";
    try {
      data[k] = JSON.parse(raw);
    } catch {
      data[k] = raw; // photos are stored as plain data URLs
    }
  }
  return { exportedAt: new Date().toISOString(), data };
}

export function downloadExport() {
  const blob = new Blob([JSON.stringify(exportAll(), null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `design-decision-gym-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function dataSummary(): { keys: number; bytes: number } {
  let keys = 0;
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(PREFIX)) continue;
    keys++;
    bytes += k.length + (localStorage.getItem(k)?.length ?? 0);
  }
  return { keys, bytes };
}

/** Delete everything the app stored on this device, including sketch canvases. */
export async function deleteAll() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
  try {
    const dbs = (await indexedDB.databases?.()) ?? [];
    await Promise.all(
      dbs
        .filter((d) => d.name && /ddg-sketch|TLDRAW/i.test(d.name))
        .map((d) => new Promise<void>((res) => {
          const r = indexedDB.deleteDatabase(d.name as string);
          r.onsuccess = r.onerror = r.onblocked = () => res();
        })),
    );
  } catch {
    // Browsers without indexedDB.databases(): the localStorage data is already gone.
  }
}
