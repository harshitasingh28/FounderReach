import { itemsToLines, type PositionedText } from "@/lib/resume/text-layout";
import { MIN_TEXT_CHARS, NO_TEXT_ERROR, describePdfError, validateResumeFile } from "@/lib/resume/pdf-errors";

/** Resumes are short. Reading only the first pages keeps big or odd files from freezing the tab. */
const MAX_PAGES = 10;

export interface PdfExtraction {
  text: string; // all pages, one line per row, top to bottom
  pageCount: number;
  pagesRead: number;
}

/**
 * Reads the text of a PDF entirely inside the browser. The file is never sent anywhere.
 * Call this from the browser only (for example from a click or drop handler).
 * Throws a ResumeReadError with a message that is safe to show to the user.
 */
export async function extractTextFromPdf(file: File): Promise<PdfExtraction> {
  const problem = validateResumeFile(file);
  if (problem) throw problem;

  let task: { destroy: () => Promise<void> } | null = null;
  try {
    // Loaded on demand so pdf.js never runs during server rendering.
    const pdfjs = await import("pdfjs-dist");
    // pdf.js does the heavy work in a Web Worker. This URL form lets Next.js bundle the worker file.
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjs.getDocument({ data });
    task = loadingTask;
    const pdf = await loadingTask.promise;
    const pagesRead = Math.min(pdf.numPages, MAX_PAGES);
    const lines: string[] = [];
    for (let n = 1; n <= pagesRead; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      const items: PositionedText[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue; // skip marked-content markers
        items.push({ str: item.str, x: item.transform[4], y: item.transform[5], width: item.width, height: item.height });
      }
      lines.push(...itemsToLines(items));
    }
    const text = lines.join("\n");
    if (text.replace(/\s/g, "").length < MIN_TEXT_CHARS) throw NO_TEXT_ERROR();
    return { text, pageCount: pdf.numPages, pagesRead };
  } catch (error) {
    throw describePdfError(error);
  } finally {
    await task?.destroy().catch(() => undefined); // frees the worker whether reading worked or not
  }
}
