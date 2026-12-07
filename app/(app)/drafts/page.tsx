import { PageHeader } from "@/components/page-header";
import { DraftsClient } from "@/components/drafts/drafts-client";

export default function DraftsPage() {
  return (
    <>
      <PageHeader title="Email drafts" description="Every email you save lives here, in this browser only." />
      <DraftsClient />
    </>
  );
}
