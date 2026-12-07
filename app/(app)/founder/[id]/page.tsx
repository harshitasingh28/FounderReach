import { UserSearch } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export default async function FounderPage({ params }: PageProps<"/founder/[id]">) {
  const { id } = await params;
  return (
    <>
      <PageHeader title="Founder profile" description="Background, company details and why this founder fits you." />
      <EmptyState
        icon={UserSearch}
        title="No founder data yet"
        description={`There is no startup record for "${id}" because the dataset has not been added yet.`}
        actionLabel="Browse startups"
        actionHref="/discover"
      />
    </>
  );
}
