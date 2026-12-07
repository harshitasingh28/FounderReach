"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Copy, FileText, Mail, SearchX, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { draftStore } from "@/lib/email/drafts";
import { browserStores, deleteDraft } from "@/lib/email/workflow";
import type { EmailDraft } from "@/lib/types/email";

/** All saved drafts, newest first. */
export function DraftsClient() {
  const { ready, items } = draftStore.useItems();
  const [query, setQuery] = useState("");
  const [toDelete, setToDelete] = useState<EmailDraft | null>(null);

  if (!ready) return <div className="space-y-3" aria-busy="true" aria-label="Loading drafts"><Skeleton className="h-10" /><Skeleton className="h-32" /><Skeleton className="h-32" /></div>;
  if (items.length === 0) {
    return <EmptyState icon={Mail} title="No drafts yet" description="Pick a startup on Discover, choose Generate email, edit it and save it. Saved drafts appear here." actionLabel="Discover startups" actionHref="/discover" />;
  }

  const q = query.trim().toLowerCase();
  const visible = items.filter((d) => !q || d.companyName.toLowerCase().includes(q) || d.subject.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  async function copy(d: EmailDraft) {
    try {
      await navigator.clipboard.writeText(`Subject: ${d.subject}\n\n${d.body}`);
      toast.success("Copied.");
    } catch {
      toast.error("Could not copy automatically. Open the draft and copy it by hand.");
    }
  }

  function confirmDelete() {
    if (!toDelete) return;
    const result = deleteDraft(browserStores, toDelete.id);
    if (result.ok) toast.success(`Draft for ${toDelete.companyName} deleted.`);
    else toast.error(result.error);
    setToDelete(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <Input type="search" aria-label="Search drafts" placeholder="Search by startup or subject" value={query} onChange={(e) => setQuery(e.target.value)} className="sm:max-w-sm" />
      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title="No drafts match your search" description="Try a different startup name or subject." />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {visible.map((d) => (
            <li key={d.id}>
              <Card className="flex h-full flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{d.companyName}</h2>
                  <Badge>{d.style === "friendly" ? "Friendly" : "Professional"}</Badge>
                  <Badge><FileText className="size-3" />Template-generated</Badge>
                  {d.reviewed && <Badge className="bg-green-100 text-green-800"><CheckCircle2 className="size-3" />Reviewed</Badge>}
                </div>
                <p className="mt-2 font-medium">{d.subject}</p>
                <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{d.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">Updated {new Date(d.updatedAt).toLocaleString()}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Button asChild size="sm"><Link href={`/review?draft=${d.id}`}>Open and edit</Link></Button>
                  <Button variant="outline" size="sm" onClick={() => copy(d)}><Copy className="size-4" />Copy</Button>
                  <Button variant="ghost" size="sm" onClick={() => setToDelete(d)}><Trash2 className="size-4" />Delete</Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={toDelete !== null} title="Delete this draft?" confirmLabel="Delete draft"
        description={`This removes the draft for ${toDelete?.companyName ?? ""} from this browser. Its tracker entry and notes are kept.`}
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
