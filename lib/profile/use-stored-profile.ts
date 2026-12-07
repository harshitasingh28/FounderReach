import { useMemo, useSyncExternalStore } from "react";
import { parseStoredProfile } from "@/lib/profile/profile";
import { readRawProfile, subscribeToProfile } from "@/lib/profile/storage";

/**
 * Reads the saved profile and updates when it changes.
 * `ready` is false on the server and during the first render, so pages can show a skeleton
 * instead of flashing "no profile" before the browser storage has been read.
 */
export function useStoredProfile() {
  const raw = useSyncExternalStore(subscribeToProfile, readRawProfile, () => undefined);
  const profile = useMemo(() => (raw ? parseStoredProfile(raw) : null), [raw]);
  return { ready: raw !== undefined, profile };
}
