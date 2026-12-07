import { Users, Sparkles, Activity } from "lucide-react";
import { placeholderCount, realStartups } from "@/lib/startups";
import { OutreachStatCards, RecentActivity } from "@/components/dashboard/outreach-panels";
import { ProfileCompletionCard } from "@/components/dashboard/profile-completion-card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export default function DashboardPage() {
  const verified = realStartups.length;
  return (
    <>
      <PageHeader title="Welcome to FounderReach" description="Start by adding your background. Everything else on this page is calculated from what you save." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <ProfileCompletionCard />
        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center gap-2"><Users className="size-4" />Verified startups</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{verified}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {verified === 0 ? `No verified records yet${placeholderCount ? ` (${placeholderCount} placeholders hidden)` : ""}` : "In the dataset"}
            </p>
          </CardContent>
        </Card>
        <OutreachStatCards />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="rec">
          <h2 id="rec" className="mb-3 flex items-center gap-2 text-base font-semibold"><Sparkles className="size-4 text-primary" />Recommended founders</h2>
          <EmptyState icon={Sparkles} title="See your ranked matches" description="Your recommendations, scores and the reasons behind them are on the Discover page. Add your background first if you have not yet." actionLabel="Open Discover" actionHref="/discover" />
        </section>
        <section aria-labelledby="act">
          <h2 id="act" className="mb-3 flex items-center gap-2 text-base font-semibold"><Activity className="size-4 text-primary" />Recent activity</h2>
          <RecentActivity />
        </section>
      </div>
    </>
  );
}
