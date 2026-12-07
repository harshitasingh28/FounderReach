import { ShieldAlert } from "lucide-react";

/** Always-visible reminder that FounderReach never contacts real founders. */
export function DemoBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-2 border-b border-[var(--warning-border)] bg-[var(--warning-bg)] px-4 py-2 text-sm text-[var(--warning-fg)]"
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong>Demo mode.</strong> Emails are never sent to founders. You can preview, copy, or
        send a test to your own address only.
      </p>
    </div>
  );
}
