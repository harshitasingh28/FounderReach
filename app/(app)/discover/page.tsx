import { PageHeader } from "@/components/page-header";
import { DiscoverClient } from "@/components/discover/discover-client";
import { placeholderCount, realStartups, rejectedCount } from "@/lib/startups";

export default function DiscoverPage() {
  return (
    <>
      <PageHeader
        title="Discover startups"
        description="Verified Indian startups ranked against your saved profile. Every score comes with the reasons behind it."
      />
      <DiscoverClient startups={realStartups} placeholderCount={placeholderCount} rejectedCount={rejectedCount} />
    </>
  );
}
