"use client";

import { Activity, Mail, Reply, Send } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { draftStore } from "@/lib/email/drafts";
import { trackerStore } from "@/lib/tracker/tracker";

/** Dashboard numbers calculated from the drafts and tracker saved in this browser. */
export function OutreachStatCards() {
  const { ready: dReady, items: drafts } = draftStore.useItems();
  const { ready: tReady, items: entries } = trackerStore.useItems();
  const ready = dReady && tReady;
  const contacted = entries.filter((e) => ["Contacted", "Replied", "Interview"].includes(e.status)).length;
  const replied = entries.filter((e) => ["Replied", "Interview"].includes(e.status)).length;
  const stats = [
    { label: "Saved drafts", value: drafts.length, note: drafts.length ? "Saved in this browser" : "Nothing drafted yet", icon: Mail },
    { label: "Contacted (manual)", value: contacted, note: "Only entries you marked yourself", icon: Send },
    { label: "Replies received", value: replied, note: "Only entries you marked yourself", icon: Reply },
  ];
  return (
    <>
      {stats.map(({ label, value, note, icon: Icon }) => (
        <Card key={label}>
          <CardHeader className="pb-1"><CardDescription className="flex items-center gap-2"><Icon className="size-4" />{label}</CardDescription></CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{ready ? value : "—"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{ready ? note : "Loading…"}</p>
          </CardContent>
        </Card>
      ))}
    </>
  );
}

/** The five most recently updated tracker entries. */
export function RecentActivity() {
  const { items } = trackerStore.useItems();
  const recent = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  if (recent.length === 0) {
    return <EmptyState icon={Activity} title="No activity yet" description="Drafts, status changes and notes will appear here." actionLabel="Browse startups" actionHref="/discover" />;
  }
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
      {recent.map((e) => (
        <li key={e.id} className="flex items-center justify-between gap-3 p-3 text-sm">
          <span><strong>{e.companyName}</strong> <span className="text-muted-foreground">· {e.status}</span></span>
          <span className="text-xs text-muted-foreground">{new Date(e.updatedAt).toLocaleDateString()}</span>
        </li>
      ))}
    </ul>
  );
}
