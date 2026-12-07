import { useMemo, useSyncExternalStore } from "react";

export type WriteResult = { ok: true } | { ok: false; error: string };

/**
 * A tiny "list saved in localStorage" helper, used for drafts and the tracker.
 *  - `sanitize` turns one untrusted saved item into a safe item (or null to drop it), so bad data never crashes the app.
 *  - `getStorage` is a parameter only so tests can pass an in-memory storage instead of the browser's.
 */
export function createListStore<T>(
  key: string,
  sanitize: (raw: unknown) => T | null,
  getStorage: () => Storage | null = () => (typeof window === "undefined" ? null : window.localStorage),
) {
  const event = `${key}:changed`;

  function readRaw(): string | null {
    try {
      return getStorage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  function parse(raw: string | null): T[] {
    if (!raw) return [];
    try {
      const data: unknown = JSON.parse(raw);
      return Array.isArray(data) ? data.map(sanitize).filter((x): x is T => x !== null) : [];
    } catch {
      return [];
    }
  }

  function read(): T[] {
    return parse(readRaw());
  }

  function write(items: T[]): WriteResult {
    const storage = getStorage();
    if (!storage) return { ok: false, error: "Browser storage is not available." };
    try {
      storage.setItem(key, JSON.stringify(items));
    } catch {
      return { ok: false, error: "Your browser blocked saving. Check that storage is allowed for this site." };
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event(event));
    return { ok: true };
  }

  function subscribe(onChange: () => void): () => void {
    window.addEventListener("storage", onChange);
    window.addEventListener(event, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(event, onChange);
    };
  }

  /** React hook. `ready` is false on the server and first render so pages can show a skeleton. */
  function useItems(): { ready: boolean; items: T[] } {
    const raw = useSyncExternalStore(subscribe, readRaw, () => undefined);
    const items = useMemo(() => (raw ? parse(raw) : []), [raw]);
    return { ready: raw !== undefined, items };
  }

  return { read, write, useItems };
}
