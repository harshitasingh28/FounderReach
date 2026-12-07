import { Settings } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Your profile, preferences and privacy information." />
      <EmptyState icon={Settings} title="Settings arrive soon" description="Preferences, generation options and privacy details will live here." actionLabel="Back to dashboard" actionHref="/dashboard" />
    </>
  );
}
