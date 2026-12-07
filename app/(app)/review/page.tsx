import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ReviewClient } from "@/components/review/review-client";
import { Skeleton } from "@/components/ui/skeleton";
import { realStartups } from "@/lib/startups";

export default function ReviewPage() {
  return (
    <>
      <PageHeader title="Review email" description="Edit, save and copy your email. Nothing is ever sent to a founder." />
      {/* useSearchParams needs a Suspense boundary so the page can still be built statically */}
      <Suspense fallback={<Skeleton className="h-96" />}>
        <ReviewClient startups={realStartups} />
      </Suspense>
    </>
  );
}
