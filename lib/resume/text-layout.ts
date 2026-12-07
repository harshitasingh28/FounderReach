/** A piece of text from a PDF page with its position (pdf.js gives many small pieces per page). */
export interface PositionedText {
  str: string;
  x: number;
  y: number; // bigger y = higher on the page
  width: number;
  height: number;
}

/**
 * Rebuilds readable lines from pdf.js text pieces: group pieces that sit on the same
 * horizontal line, order them left to right, and add a space only where there is a visible gap.
 * Lines come back top to bottom.
 */
export function itemsToLines(items: PositionedText[]): string[] {
  const pieces = items.filter((i) => i.str.length > 0).sort((a, b) => b.y - a.y || a.x - b.x);

  const rows: { y: number; items: PositionedText[] }[] = [];
  for (const item of pieces) {
    const row = rows[rows.length - 1];
    const tolerance = Math.max(2, item.height * 0.4);
    if (row && Math.abs(row.y - item.y) <= tolerance) row.items.push(item);
    else rows.push({ y: item.y, items: [item] });
  }

  return rows
    .map((row) => {
      const ordered = [...row.items].sort((a, b) => a.x - b.x);
      let text = "";
      let prevEnd: number | null = null;
      for (const item of ordered) {
        const gap = prevEnd === null ? 0 : item.x - prevEnd;
        if (prevEnd !== null && gap > Math.max(1, item.height * 0.15) && !text.endsWith(" ") && !item.str.startsWith(" ")) text += " ";
        text += item.str;
        prevEnd = item.x + item.width;
      }
      return text.replace(/[ \t]+/g, " ").trim();
    })
    .filter((line) => line.length > 0);
}
