import type { MatchResult } from "@/lib/matching/match";
import { cn } from "@/lib/utils";

/** The six weighted factors behind a score: points earned, points possible, and why. */
export function ScoreBreakdown({ match }: { match: MatchResult }) {
  return (
    <ul className="flex flex-col gap-3">
      {match.breakdown.map((c) => (
        <li key={c.key}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{c.label}</span>
            <span className={cn("tabular-nums", c.evaluated ? "" : "text-muted-foreground")}>
              {c.evaluated ? `${c.points.toFixed(1)} / ${c.weight}` : `Not evaluated / ${c.weight}`}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-primary" style={{ width: `${c.evaluated ? c.ratio * 100 : 0}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{c.note}</p>
        </li>
      ))}
      <li className="border-t border-border pt-2 text-xs text-muted-foreground">
        Total {match.score} out of 100. Factors that could not be judged earn 0 points, so missing data never raises a score.
      </li>
    </ul>
  );
}
