import Link from "next/link";
import { ExternalLink, Info, MapPin, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScoreBreakdown } from "@/components/discover/score-breakdown";
import type { ScoredStartup } from "@/lib/matching/discover";
import { cn } from "@/lib/utils";

/** A website is only shown as a link once a person has verified the record (lastVerifiedAt is set). */
export const isVerified = (lastVerifiedAt: string | null) => lastVerifiedAt !== null;

export function scoreTone(score: number) {
  if (score >= 70) return "bg-green-100 text-green-800";
  if (score >= 40) return "bg-primary-soft text-primary";
  return "bg-muted text-muted-foreground";
}

export function WebsiteLink({ url, verified }: { url: string; verified: boolean }) {
  if (!verified) return <span className="text-muted-foreground">Website not verified yet</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
      {new URL(url).hostname.replace(/^www\./, "")}<ExternalLink className="size-3" />
    </a>
  );
}

export function StartupCard({ item, onOpen }: { item: ScoredStartup; onOpen: (id: string, opener: HTMLElement) => void }) {
  const { startup: s, match } = item;
  const verified = isVerified(s.lastVerifiedAt);
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">{s.companyName}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Badge>{s.sector}</Badge>
            <span className="text-xs text-muted-foreground">Stage: {s.startupStage}</span>
            {!verified && <Badge className="bg-[var(--warning-bg)] text-[var(--warning-fg)]">Unverified record</Badge>}
          </div>
        </div>
        {match && (
          <div className={cn("shrink-0 rounded-lg px-3 py-2 text-center", scoreTone(match.score))} aria-label={`${match.score} percent match`}>
            <p className="text-2xl font-semibold leading-none tabular-nums">{match.score}%</p>
            <p className="mt-1 text-[11px] font-medium">match</p>
          </div>
        )}
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{s.headquarters}</span>
        <WebsiteLink url={s.website} verified={verified} />
      </p>

      {match ? (
        <>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            {match.reasons.slice(0, 2).map((r) => <li key={r}>{r}</li>)}
          </ul>
          {match.limitedData && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--warning-bg)] p-2 text-xs text-[var(--warning-fg)]">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              Limited data: only {match.dataCoverage} of 100 points could be judged. Complete your profile for a fuller picture.
            </p>
          )}
          {match.matchedSkills.length > 0 && (
            <div className="mt-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">Matched skills</p>
              <ul className="flex flex-wrap gap-1.5">
                {match.matchedSkills.slice(0, 6).map((k) => <li key={k} className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">{k}</li>)}
                {match.matchedSkills.length > 6 && <li className="px-1 text-xs text-muted-foreground">+{match.matchedSkills.length - 6} more</li>}
              </ul>
            </div>
          )}
          {match.missingSkills.length > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Not matched: {match.missingSkills.slice(0, 4).join(", ")}{match.missingSkills.length > 4 ? ` and ${match.missingSkills.length - 4} more` : ""}
            </p>
          )}
          <details className="mt-3 rounded-lg border border-border bg-background p-3 text-sm">
            <summary className="cursor-pointer font-medium">Score breakdown</summary>
            <div className="mt-3"><ScoreBreakdown match={match} /></div>
          </details>
        </>
      ) : (
        <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{s.description}</p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Button variant="outline" size="sm" onClick={(e) => onOpen(s.id, e.currentTarget)}>View details</Button>
        {match && <Button asChild size="sm"><Link href={`/review?startup=${s.id}`}><Mail className="size-4" />Generate email</Link></Button>}
      </div>
    </Card>
  );
}
