import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Used wherever a page has no data yet. Always points to the next useful action. */
export function EmptyState({
  icon: Icon, title, description, actionLabel, actionHref,
}: { icon: LucideIcon; title: string; description: string; actionLabel?: string; actionHref?: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-6" />
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {actionLabel && actionHref && (
        <Button asChild className="mt-5"><Link href={actionHref}>{actionLabel}</Link></Button>
      )}
    </div>
  );
}
