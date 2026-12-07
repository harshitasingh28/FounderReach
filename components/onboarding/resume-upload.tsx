"use client";

import { useRef, useState, type DragEvent } from "react";
import { AlertCircle, CheckCircle2, FileText, Loader2, Replace, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { describePdfError } from "@/lib/resume/pdf-errors";
import { extractTextFromPdf } from "@/lib/resume/pdf";
import { parseResumeText, type ParsedResume } from "@/lib/resume/parse-resume";
import { cn } from "@/lib/utils";

type Status = "reading" | "success" | "error";
interface FileInfo { name: string; size: number; status: Status; message: string }

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/**
 * Drag-and-drop / browse PDF picker. The file is read here in the browser by pdf.js and is never uploaded.
 * Only the parsed result is passed up to the page.
 */
export function ResumeUpload({ onParsed, onRemove }: { onParsed: (parsed: ParsedResume) => void; onRemove: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const latest = useRef(0); // lets us ignore an older file if the user picks another while it is still reading
  const [file, setFile] = useState<FileInfo | null>(null);
  const [dragging, setDragging] = useState(false);

  async function handleFile(selected: File) {
    const token = ++latest.current;
    setFile({ name: selected.name, size: selected.size, status: "reading", message: "Reading your resume in the browser…" });
    try {
      const { text, pagesRead } = await extractTextFromPdf(selected);
      if (token !== latest.current) return;
      const parsed = parseResumeText(text);
      const found = parsed.found.length ? parsed.found.join(", ") : "no recognisable details";
      setFile({ name: selected.name, size: selected.size, status: "success", message: `Read ${pagesRead} page${pagesRead > 1 ? "s" : ""}. Found: ${found}.` });
      onParsed(parsed);
    } catch (error) {
      if (token !== latest.current) return;
      setFile({ name: selected.name, size: selected.size, status: "error", message: describePdfError(error).message });
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) void handleFile(dropped);
  }

  function remove() {
    latest.current++;
    setFile(null);
    onRemove();
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn("rounded-xl border-2 border-dashed bg-card p-6 transition-colors", dragging ? "border-primary bg-primary-soft" : "border-border")}
    >
      <input
        ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="Choose a PDF resume" data-testid="resume-input"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void handleFile(f); }}
      />

      {!file ? (
        <div className="flex flex-col items-center text-center">
          <span className="mb-3 grid size-12 place-items-center rounded-full bg-primary-soft text-primary"><UploadCloud className="size-6" /></span>
          <p className="font-medium">Drag and drop your resume here</p>
          <p className="mt-1 text-sm text-muted-foreground">PDF only, up to 5 MB, with selectable text</p>
          <Button type="button" className="mt-4" onClick={() => inputRef.current?.click()}>Browse files</Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><FileText className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
            <p role={file.status === "error" ? "alert" : "status"} className={cn("mt-2 flex items-start gap-2 text-sm", file.status === "error" ? "text-red-700" : file.status === "success" ? "text-green-700" : "text-muted-foreground")}>
              {file.status === "reading" && <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" />}
              {file.status === "success" && <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
              {file.status === "error" && <AlertCircle className="mt-0.5 size-4 shrink-0" />}
              <span>{file.message}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={file.status === "reading"}><Replace className="size-4" />Replace</Button>
            <Button type="button" variant="ghost" size="sm" onClick={remove}><Trash2 className="size-4" />Remove</Button>
          </div>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Your resume is read inside your browser. It is not uploaded anywhere, and the PDF itself is not stored.
      </p>
    </div>
  );
}
