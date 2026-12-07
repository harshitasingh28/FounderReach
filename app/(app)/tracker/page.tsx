import { PageHeader } from "@/components/page-header";
import { TrackerClient } from "@/components/tracker/tracker-client";

export default function TrackerPage() {
  return (
    <>
      <PageHeader title="Outreach tracker" description="Follow each conversation from draft to reply. You decide every status." />
      <TrackerClient />
    </>
  );
}
