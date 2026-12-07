import { describe, expect, it } from "vitest";
import { MAX_RESUME_BYTES, ResumeReadError, describePdfError, validateResumeFile } from "./pdf-errors";
import { itemsToLines } from "./text-layout";

describe("validateResumeFile", () => {
  const pdf = { name: "cv.pdf", type: "application/pdf", size: 1000 };
  it("accepts a normal PDF, even when the browser gives no MIME type", () => {
    expect(validateResumeFile(pdf)).toBeNull();
    expect(validateResumeFile({ ...pdf, type: "" })).toBeNull();
  });
  it("rejects other file types, empty files and files over 5 MB", () => {
    expect(validateResumeFile({ name: "cv.docx", type: "application/msword", size: 10 })?.code).toBe("wrong_type");
    expect(validateResumeFile({ ...pdf, size: 0 })?.code).toBe("empty");
    expect(validateResumeFile({ ...pdf, size: MAX_RESUME_BYTES + 1 })?.code).toBe("too_large");
  });
});

describe("describePdfError", () => {
  it("maps pdf.js errors to friendly messages", () => {
    expect(describePdfError({ name: "PasswordException" }).code).toBe("password");
    expect(describePdfError({ name: "InvalidPDFException" }).code).toBe("invalid");
    expect(describePdfError(new Error("boom")).code).toBe("unknown");
    expect(describePdfError("weird").code).toBe("unknown");
  });
  it("passes our own errors through unchanged", () => {
    const own = new ResumeReadError("no_text", "scanned");
    expect(describePdfError(own)).toBe(own);
  });
});

describe("itemsToLines", () => {
  const item = (str: string, x: number, y: number, width = str.length * 5) => ({ str, x, y, width, height: 10 });
  it("returns nothing for no items", () => expect(itemsToLines([])).toEqual([]));
  it("orders lines top to bottom and words left to right", () => {
    const lines = itemsToLines([item("world", 40, 700), item("Second line", 10, 680), item("Hello", 10, 700)]);
    expect(lines).toEqual(["Hello world", "Second line"]);
  });
  it("adds a space only where there is a gap", () => {
    expect(itemsToLines([item("Re", 10, 700, 10), item("act", 20, 700, 15)])).toEqual(["React"]);
    expect(itemsToLines([item("Re", 10, 700, 10), item("act", 30, 700, 15)])).toEqual(["Re act"]);
  });
});
