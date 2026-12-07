import type { CandidateProfile } from "@/lib/types/profile";
import { normalizeProfile, parseStoredProfile } from "@/lib/profile/profile";

/** The profile lives only in this browser. Bump the version in the key if the shape ever changes. */
export const PROFILE_STORAGE_KEY = "founderreach:profile:v1";
const CHANGE_EVENT = "founderreach:profile-changed";

/** Raw saved JSON, or null. Safe if storage is blocked (e.g. some private modes). */
export function readRawProfile(): string | null {
  try {
    return window.localStorage.getItem(PROFILE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function loadProfile(): CandidateProfile | null {
  return parseStoredProfile(readRawProfile());
}

export type SaveResult = { ok: true; profile: CandidateProfile } | { ok: false; error: string };

export function saveProfile(profile: CandidateProfile): SaveResult {
  const toSave = { ...normalizeProfile(profile), updatedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    return { ok: false, error: "Your browser blocked saving. Check that storage is allowed for this site." };
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return { ok: true, profile: toSave };
}

export function deleteProfile(): boolean {
  try {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}

/** Lets React re-render when the profile changes here or in another tab. */
export function subscribeToProfile(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
