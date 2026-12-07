/**
 * Validates data/startups.json and writes data/startups.csv.
 *
 *   npm run data:export                  validate, then write the CSV
 *   npm run data:validate                validate only (writes nothing)
 *   npm run data:export -- --strict      also reject PLACEHOLDER records (use before deploying real data)
 *
 * Exits with code 1 if any record is rejected, so a broken dataset can never be exported quietly.
 */
import fs from "node:fs";
import path from "node:path";
import { startupsToCsv } from "../lib/csv";
import { validateDataset } from "../lib/validators/startup-validator";

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const strict = args.includes("--strict");

const jsonPath = path.resolve(process.cwd(), "data/startups.json");
const csvPath = path.resolve(process.cwd(), "data/startups.csv");

let raw: unknown;
try {
  raw = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
} catch (error) {
  console.error(`Could not read ${jsonPath}: ${(error as Error).message}`);
  process.exit(1);
}

const report = validateDataset(raw, { allowPlaceholders: !strict });

console.log(`Accepted: ${report.accepted.length}   Rejected: ${report.rejected.length}   Placeholders: ${report.placeholderCount}`);
report.warnings.forEach((w) => console.warn(`  warning: ${w}`));

if (report.rejected.length > 0) {
  for (const r of report.rejected) {
    console.error(`\nRejected record #${r.index} (${r.id ?? "no id"}):`);
    r.errors.forEach((e) => console.error(`  - ${e}`));
  }
  process.exit(1);
}

if (report.placeholderCount > 0) {
  console.warn("\nNote: the dataset still contains PLACEHOLDER records. Replace them with manually verified data.");
}

if (checkOnly) {
  console.log("Validation passed. No file written (--check).");
} else {
  fs.writeFileSync(csvPath, startupsToCsv(report.accepted), "utf8");
  console.log(`Wrote ${report.accepted.length} rows to ${path.relative(process.cwd(), csvPath)}`);
}
