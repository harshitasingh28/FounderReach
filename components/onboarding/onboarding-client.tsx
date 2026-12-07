"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { ProfileWorkspace } from "@/components/onboarding/profile-workspace";
import { useStoredProfile } from "@/lib/profile/use-stored-profile";

/** Waits until the browser's saved profile has been read, then shows the form with it. */
export function OnboardingClient() {
  const { ready, profile } = useStoredProfile();
  if (!ready) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading your profile">
        <Skeleton className="h-40" />
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  return <ProfileWorkspace saved={profile} />;
}
