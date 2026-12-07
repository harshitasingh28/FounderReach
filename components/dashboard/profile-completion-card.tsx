"use client";

import { UserCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { profileCompletion } from "@/lib/profile/profile";
import { useStoredProfile } from "@/lib/profile/use-stored-profile";

/** Dashboard card whose number is calculated from the profile saved in this browser. */
export function ProfileCompletionCard() {
  const { ready, profile } = useStoredProfile();
  const result = profile ? profileCompletion(profile) : null;
  const value = !ready ? "—" : `${result?.percent ?? 0}%`;
  const note = !ready ? "Loading…" : !result ? "No profile saved yet" : result.missing.length === 0 ? "Profile complete" : `${result.missing.length} of 10 items still empty`;
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardDescription className="flex items-center gap-2"><UserCheck className="size-4" />Profile completion</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      </CardContent>
    </Card>
  );
}
