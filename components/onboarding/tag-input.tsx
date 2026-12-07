"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addTag } from "@/lib/profile/profile";

/** A list of short chips (skills, interests). Type and press Enter or comma to add; click the X to remove. */
export function TagInput({
  id, values, onChange, placeholder, suggestions = [], hasError,
}: { id: string; values: string[]; onChange: (next: string[]) => void; placeholder: string; suggestions?: readonly string[]; hasError?: boolean }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

  function add(raw: string) {
    const result = addTag(values, raw);
    if (result.added) { onChange(result.list); setText(""); setNote(""); }
    else if (raw.trim()) setNote(`"${raw.trim()}" is already in the list.`);
  }

  const unused = suggestions.filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          id={id} value={text} placeholder={placeholder} aria-invalid={hasError} aria-describedby={hasError ? `${id}-error` : undefined}
          onChange={(e) => { setText(e.target.value); setNote(""); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(text); } }}
        />
        <Button type="button" variant="outline" onClick={() => add(text)}><Plus className="size-4" />Add</Button>
      </div>
      {note && <p role="status" className="text-xs text-muted-foreground">{note}</p>}
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Added items">
          {values.map((v) => (
            <li key={v} className="flex items-center gap-1 rounded-full bg-primary-soft py-1 pl-3 pr-1 text-sm text-primary">
              {v}
              <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="grid size-5 cursor-pointer place-items-center rounded-full hover:bg-primary/15">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {unused.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          Suggestions:
          {unused.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="cursor-pointer rounded-full border border-border px-2 py-0.5 hover:bg-muted">+ {s}</button>
          ))}
        </p>
      )}
    </div>
  );
}
