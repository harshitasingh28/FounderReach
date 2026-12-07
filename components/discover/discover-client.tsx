"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Database, SearchX, UserRound } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StartupCard } from "@/components/discover/startup-card";
import { StartupDetailsDialog } from "@/components/discover/startup-details-dialog";
import { ALL, DEFAULT_FILTERS, applyFilters, filterOptions, rankStartups, type DiscoverFilters } from "@/lib/matching/discover";
import { useStoredProfile } from "@/lib/profile/use-stored-profile";
import type { Startup } from "@/lib/types/startup";

/**
 * Ranks the real startups against the saved profile. Because it reads the profile through the same hook as the
 * onboarding page, scores update by themselves whenever the profile is saved or deleted.
 */
export function DiscoverClient({ startups, placeholderCount, rejectedCount }: { startups: Startup[]; placeholderCount: number; rejectedCount: number }) {
  const { ready, profile } = useStoredProfile();
  const [filters, setFilters] = useState<DiscoverFilters>(DEFAULT_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const ranked = useMemo(() => rankStartups(profile, startups), [profile, startups]);
  const options = useMemo(() => filterOptions(ranked), [ranked]);
  const visible = useMemo(() => applyFilters(ranked, filters), [ranked, filters]);
  const opened = ranked.find((i) => i.startup.id === openId) ?? null;

  const set = <K extends keyof DiscoverFilters>(key: K, value: DiscoverFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const filtersActive = filters.query !== "" || filters.sector !== ALL || filters.location !== ALL || filters.stage !== ALL;
  const open = useCallback((id: string, el: HTMLElement) => { opener.current = el; setOpenId(id); }, []);
  const close = useCallback(() => { setOpenId(null); opener.current?.focus(); }, []);

  if (!ready) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading startups">
        <Skeleton className="h-12" />
        <div className="grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>
      </div>
    );
  }

  if (ranked.length === 0) {
    return (
      <EmptyState
        icon={Database}
        title="More verified startup data is needed"
        description={`There are no verified startups to recommend yet. ${placeholderCount > 0 ? `The dataset currently holds only ${placeholderCount} placeholder record${placeholderCount === 1 ? "" : "s"}, which are never shown as recommendations. ` : ""}${rejectedCount > 0 ? `${rejectedCount} record${rejectedCount === 1 ? " was" : "s were"} skipped because validation failed. ` : ""}Add hand-verified startups to data/startups.json (see data/README.md), then run npm run data:validate.`}
        actionLabel="Back to dashboard"
        actionHref="/dashboard"
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {!profile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-sm"><UserRound className="size-4 text-primary" />Add your background to see how well each startup matches you.</p>
          <Button asChild size="sm"><Link href="/onboarding">Add your background</Link></Button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input type="search" aria-label="Search by startup name" placeholder="Search by startup name" value={filters.query} onChange={(e) => set("query", e.target.value)} className="lg:col-span-2" />
        <Select aria-label="Filter by sector" value={filters.sector} onChange={(e) => set("sector", e.target.value)}>
          <option value={ALL}>All sectors</option>{options.sectors.map((v) => <option key={v}>{v}</option>)}
        </Select>
        <Select aria-label="Filter by location" value={filters.location} onChange={(e) => set("location", e.target.value)}>
          <option value={ALL}>All locations</option>{options.locations.map((v) => <option key={v}>{v}</option>)}
        </Select>
        <Select aria-label="Filter by stage" value={filters.stage} onChange={(e) => set("stage", e.target.value)}>
          <option value={ALL}>All stages</option>{options.stages.map((v) => <option key={v}>{v}</option>)}
        </Select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status">
          Showing {visible.length} of {ranked.length} verified startup{ranked.length === 1 ? "" : "s"}
          {placeholderCount > 0 ? `. ${placeholderCount} placeholder record${placeholderCount === 1 ? " is" : "s are"} hidden` : ""}.
        </p>
        <div className="flex items-center gap-2">
          {filtersActive && <Button variant="ghost" size="sm" onClick={() => setFilters((f) => ({ ...DEFAULT_FILTERS, sort: f.sort }))}>Clear filters</Button>}
          <Select aria-label="Sort startups" value={filters.sort} onChange={(e) => set("sort", e.target.value as DiscoverFilters["sort"])} className="w-48">
            <option value="match" disabled={!profile}>Highest match score</option>
            <option value="name">Alphabetical (A to Z)</option>
          </Select>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title="No startups match your filters" description="Try a different name or clear some filters." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => <StartupCard key={item.startup.id} item={item} onOpen={open} />)}
        </div>
      )}

      <StartupDetailsDialog item={opened} onClose={close} />
    </div>
  );
}
