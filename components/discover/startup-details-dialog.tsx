import Link from "next/link";
import { ExternalLink, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ScoreBreakdown } from "@/components/discover/score-breakdown";
import { WebsiteLink, isVerified, scoreTone } from "@/components/discover/startup-card";
import type { ScoredStartup } from "@/lib/matching/discover";
import { cn } from "@/lib/utils";

const isKnown = (v: string) => v.trim() !== "" && v.trim().toLowerCase() !== "unknown";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

/** Everything we hold about one startup. Only real, validated records reach this dialog. Founder email is never shown here. */
export function StartupDetailsDialog({ item, onClose }: { item: ScoredStartup | null; onClose: () => void }) {
  const s = item?.startup;
  const match = item?.match ?? null;
  const verified = s ? isVerified(s.lastVerifiedAt) : false;
  const matchedKeys = new Set(match?.matchedSkills.map((k) => k.toLowerCase()));

  return (
    <Dialog open={!!item} title={s?.companyName ?? ""} onClose={onClose}>
      {s && (
        <div className="flex flex-col gap-6">
          {match && (
            <div className="flex items-center gap-4">
              <div className={cn("rounded-lg px-4 py-2 text-center", scoreTone(match.score))}>
                <p className="text-3xl font-semibold leading-none tabular-nums">{match.score}%</p>
                <p className="mt-1 text-xs font-medium">match</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {match.limitedData ? `Limited data: only ${match.dataCoverage} of 100 points could be judged.` : "Based on your saved profile."}
              </p>
              <Button asChild size="sm" className="ml-auto"><Link href={`/review?startup=${s.id}`}><Mail className="size-4" />Generate email</Link></Button>
            </div>
          )}

          {!verified && (
            <p className="rounded-lg bg-[var(--warning-bg)] p-3 text-sm text-[var(--warning-fg)]">
              This record has not been marked as verified yet, so treat its details with care and check the sources below.
            </p>
          )}

          <section>
            <h3 className="mb-1 text-sm font-semibold">About</h3>
            <p className="text-sm">{s.description}</p>
          </section>

          <dl className="grid gap-4 sm:grid-cols-2">
            <Fact label="Sector">{s.sector}</Fact>
            <Fact label="Stage">{isKnown(s.startupStage) ? s.startupStage : "Unknown"}</Fact>
            <Fact label="Headquarters">{isKnown(s.headquarters) ? s.headquarters : "Unknown"}</Fact>
            <Fact label="Website"><WebsiteLink url={s.website} verified={verified} /></Fact>
            <Fact label="Founder">{s.founderName}, {s.founderRole}</Fact>
            <Fact label="Founder profile">
              {s.founderLinkedIn ? (
                <a href={s.founderLinkedIn} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Public profile<ExternalLink className="size-3" /></a>
              ) : "Not publicly available"}
            </Fact>
            <Fact label="Last verified">{s.lastVerifiedAt ?? "Not verified yet"}</Fact>
          </dl>

          <section>
            <h3 className="mb-2 text-sm font-semibold">Required skills</h3>
            {s.skills.length === 0 ? <p className="text-sm text-muted-foreground">No skills are listed for this startup.</p> : (
              <ul className="flex flex-wrap gap-1.5">
                {s.skills.map((k) => (
                  <li key={k} className={cn("rounded-full px-2.5 py-0.5 text-xs", matchedKeys.has(k.toLowerCase()) ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground")}>
                    {k}{matchedKeys.has(k.toLowerCase()) ? " ✓" : ""}
                  </li>
                ))}
              </ul>
            )}
            {match && <p className="mt-2 text-xs text-muted-foreground">Green skills with a tick are on your profile.</p>}
          </section>

          {match && (
            <>
              <section>
                <h3 className="mb-2 text-sm font-semibold">Why this match</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm">{match.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              </section>
              <section>
                <h3 className="mb-3 text-sm font-semibold">Score breakdown</h3>
                <ScoreBreakdown match={match} />
              </section>
            </>
          )}

          <section>
            <h3 className="mb-2 text-sm font-semibold">Sources</h3>
            <ul className="space-y-1 text-sm">
              {s.sourceUrls.map((u) => (
                <li key={u} className="break-all"><a href={u} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{u}</a></li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">{s.sourceNotes}</p>
          </section>
        </div>
      )}
    </Dialog>
  );
}
