import { PageHeader } from "@/components/page-header";
import { OnboardingClient } from "@/components/onboarding/onboarding-client";

export default function OnboardingPage() {
  return (
    <>
      <PageHeader
        title="My background"
        description="Upload your resume to fill in your profile, or type it in yourself. Everything stays in this browser."
      />
      <OnboardingClient />
    </>
  );
}
