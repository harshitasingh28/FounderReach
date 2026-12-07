/** Limits for an uploaded resume. */
export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_TEXT_CHARS = 40; // fewer letters than this means the PDF has no real text (likely scanned)

export type ResumeErrorCode = "wrong_type" | "empty" | "too_large" | "password" | "invalid" | "no_text" | "unknown";

/** An error whose message is safe to show to the user as-is. */
export class ResumeReadError extends Error {
  readonly code: ResumeErrorCode;
  constructor(code: ResumeErrorCode, message: string) {
    super(message);
    this.name = "ResumeReadError";
    this.code = code;
  }
}

/** Checks the file before reading it. Returns an error to show, or null if the file is acceptable. */
export function validateResumeFile(file: { name: string; type: string; size: number }): ResumeReadError | null {
  const looksLikePdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!looksLikePdf) return new ResumeReadError("wrong_type", "Please upload a PDF file. Other formats are not supported.");
  if (file.size === 0) return new ResumeReadError("empty", "This file is empty. Choose a different PDF.");
  if (file.size > MAX_RESUME_BYTES) {
    return new ResumeReadError("too_large", `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.`);
  }
  return null;
}

/** Turns whatever pdf.js throws into a friendly message. */
export function describePdfError(error: unknown): ResumeReadError {
  if (error instanceof ResumeReadError) return error;
  const name = typeof error === "object" && error !== null && "name" in error ? String((error as { name: unknown }).name) : "";
  if (name === "PasswordException") {
    return new ResumeReadError("password", "This PDF is password protected. Remove the password, then upload it again.");
  }
  if (name === "InvalidPDFException" || name === "MissingPDFException" || name === "FormatError") {
    return new ResumeReadError("invalid", "This file could not be read as a PDF. It may be damaged. Try exporting the resume again.");
  }
  return new ResumeReadError("unknown", "Something went wrong while reading this PDF. Try again, or fill in the profile by hand.");
}

export const NO_TEXT_ERROR = () =>
  new ResumeReadError(
    "no_text",
    "No selectable text was found. This looks like a scanned or image-only PDF. OCR (reading text from images) is not supported yet, so please upload a text-based PDF or fill in the profile by hand.",
  );
