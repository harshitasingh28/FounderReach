"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Info, KanbanSquare, SearchX, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { draftStore } from "@/lib/email/drafts";
import { filterEntries, isStatus, removeEntry, setNotes, setStatus, trackerStore, type TrackerFilters } from "@/lib/tracker/tracker";
import { TRACKER_STATUSES, type TrackerEntry } from "@/lib/types/email";

/** Notes box that saves when you click away. */
function NotesCell({ entry }: { entry: TrackerEntry }) {
  const [value, setValue] = useState(entry.notes);
  function save() {
    if (value === entry.notes) return;
    const result = trackerStore.write(setNotes(trackerStore.read(), entry.id, value));
    if (result.ok) toast.success("Notes saved."); else toast.error(result.error);
  }
  return <Textarea aria-label={`Notes for ${entry.companyName}`} value={value} maxLength={2000} placeholder="Add a note" className="min-h-16 min-w-48" onChange={(e) => setValue(e.target.value)} onBlur={save} />;
}

export function TrackerClient() {
  const { ready, items } = trackerStore.useItems();
  const { items: drafts } = draftStore.useItems();
  const [filters, setFilters] = useState<TrackerFilters>({ status: "all", query: "" });
  const [toDelete, setToDelete] = useState<TrackerEntry | null>(null);

  if (!ready) return <div className="space-y-3" aria-busy="true" aria-label="Loading tracker"><Skeleton className="h-10" /><Skeleton className="h-48" /></div>;
  if (items.length === 0) {
    return <EmptyState icon={KanbanSquare} title="Nothing to track yet" description="When you save a draft, it appears here with a status and notes." actionLabel="Go to drafts" actionHref="/drafts" />;
  }

  const visible = filterEntries(items, filters);
  const draftIds = new Set(drafts.map((d) => d.id));

  function changeStatus(entry: TrackerEntry, value: string) {
    if (!isStatus(value)) return;
    const result = trackerStore.write(setStatus(trackerStore.read(), entry.id, value));
    if (result.ok) toast.success(`${entry.companyName}: status set to ${value}.`); else toast.error(result.error);
  }

  function confirmDelete() {
    if (!toDelete) return;
    const result = trackerStore.write(removeEntry(trackerStore.read(), toDelete.id));
    if (result.ok) toast.success(`Tracker entry for ${toDelete.companyName} deleted.`); else toast.error(result.error);
    setToDelete(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-start gap-2 rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        You control these statuses. Only &quot;Reviewed&quot; and &quot;Test Sent&quot; can change by themselves (when you mark a draft reviewed or a test email is accepted). FounderReach never marks anyone as Contacted or Replied.
      </p>
      <div className="flex flex-wrap gap-3">
        <Input type="search" aria-label="Search by startup name" placeholder="Search by startup name" value={filters.query} onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))} className="sm:max-w-xs" />
        <Select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TrackerFilters["status"] }))} className="sm:w-48">
          <option value="all">All statuses</option>
          {TRACKER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title="No entries match" description="Try a different name or status." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr><th className="p-3 font-medium">Startup</th><th className="p-3 font-medium">Status</th><th className="p-3 font-medium">Draft</th><th className="p-3 font-medium">Updated</th><th className="p-3 font-medium">Notes</th><th className="p-3"><span className="sr-only">Delete</span></th></tr>
            </thead>
            <tbody>
              {visible.map((e) => (
                <tr key={e.id} className="border-b border-border align-top last:border-0">
                  <td className="p-3 font-medium">{e.companyName}</td>
                  <td className="p-3"><Select aria-label={`Status for ${e.companyName}`} value={e.status} onChange={(ev) => changeStatus(e, ev.target.value)} className="h-9 w-36">{TRACKER_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></td>
                  <td className="p-3">{draftIds.has(e.draftId) ? <Link href={`/review?draft=${e.draftId}`} className="text-primary hover:underline">Open draft</Link> : <span className="text-muted-foreground">Draft deleted</span>}</td>
                  <td className="p-3 whitespace-nowrap text-muted-foreground">{new Date(e.updatedAt).toLocaleDateString()}</td>
                  <td className="p-3"><NotesCell entry={e} /></td>
                  <td className="p-3"><Button variant="ghost" size="sm" aria-label={`Delete tracker entry for ${e.companyName}`} onClick={() => setToDelete(e)}><Trash2 className="size-4" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null} title="Delete this tracker entry?" confirmLabel="Delete entry"
        description={`This removes the entry and notes for ${toDelete?.companyName ?? ""}. The email draft itself is not deleted.`}
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
