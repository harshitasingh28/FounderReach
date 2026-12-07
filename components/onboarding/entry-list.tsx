"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { newId } from "@/lib/profile/profile";
import type { ProfileEntry } from "@/lib/types/profile";

/** Editable list of projects or experience entries (title + description), with add and remove. */
export function EntryList({
  idPrefix, singular, entries, onChange, error, titlePlaceholder, descriptionPlaceholder,
}: {
  idPrefix: string; singular: string; entries: ProfileEntry[]; onChange: (next: ProfileEntry[]) => void;
  error?: string; titlePlaceholder: string; descriptionPlaceholder: string;
}) {
  const patch = (id: string, change: Partial<ProfileEntry>) => onChange(entries.map((e) => (e.id === id ? { ...e, ...change } : e)));

  return (
    <div className="flex flex-col gap-3">
      {entries.length === 0 && <p className="text-sm text-muted-foreground">No {singular}s yet. Add one by hand or upload a resume.</p>}
      {entries.map((e, i) => (
        <div key={e.id} className="rounded-lg border border-border bg-background p-3">
          <div className="flex items-start gap-2">
            <Input aria-label={`${singular} ${i + 1} title`} id={`${idPrefix}-${e.id}-title`} value={e.title} placeholder={titlePlaceholder} onChange={(ev) => patch(e.id, { title: ev.target.value })} />
            <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${singular} ${i + 1}`} onClick={() => onChange(entries.filter((x) => x.id !== e.id))}>
              <Trash2 className="size-4" />
            </Button>
          </div>
          <Textarea aria-label={`${singular} ${i + 1} description`} className="mt-2" value={e.description} placeholder={descriptionPlaceholder} onChange={(ev) => patch(e.id, { description: ev.target.value })} />
        </div>
      ))}
      {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
      <div>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...entries, { id: newId(), title: "", description: "" }])}>
          <Plus className="size-4" />Add {singular}
        </Button>
      </div>
    </div>
  );
}
