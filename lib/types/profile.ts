/** One project or one experience entry. `id` lets React track entries while they are edited. */
export interface ProfileEntry {
  id: string;
  title: string;
  description: string;
}

/** The candidate's profile. Saved in this browser only (localStorage). The PDF itself is never stored. */
export interface CandidateProfile {
  fullName: string;
  email: string;
  phone: string;
  skills: string[];
  education: string; // free text, one item per line
  projects: ProfileEntry[];
  experience: ProfileEntry[];
  preferredRole: string;
  preferredLocation: string;
  careerInterests: string[];
  preferredStages: string[]; // optional: startup stages the candidate prefers, e.g. "Seed" (used by matching)
  updatedAt: string | null; // ISO timestamp of the last save, null if never saved
}
