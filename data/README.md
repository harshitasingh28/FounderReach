# Startup dataset

`data/startups.json` is the only source of startup and founder data in FounderReach.

## Current status

**The file holds 18 hand-researched Indian startups, last checked on 2026-12-06.**
Each record was checked against the company's own website or official page (About, leadership, investor relations,
press release or developer docs) **and** at least one independent public source (for example Wikipedia, Y Combinator,
TechCrunch, Entrepreneur India, YourStory, Business Standard, Tracxn or CB Insights). The pages used are listed in each
record's `sourceUrls`, and `sourceNotes` says what each one confirmed.

What is deliberately **not** in the data:
- `founderEmail` is `null` for every record and `emailVerificationStatus` is `unknown`. No email was found or guessed.
- `founderLinkedIn` is `null` for every record. No LinkedIn pages were visited or scraped.
- No hiring status or internship availability is recorded.
- `startupStage` is `Unknown` unless a source named the round or status (for example Public, Series B).
- `skills` is empty when no source states a technology the company uses. Where it is filled, it comes from the company's
  own developer docs (for example official SDK lists) or other sources named in `sourceNotes`.

Things to know when reading a record:
- Several companies were founded in India but now list a US headquarters (for example Postman, Chargebee, Atlan, MoEngage).
  `headquarters` follows what the sources say, and `sourceNotes` mentions the India origin.
- Where sources disagreed (for example CleverTap, Zluri, Atlan), the note says so. Recheck those before relying on them.
- Roles can change. Freshworks' founder role is dated May 2024 and Whatfix's CEO change is dated September 2026.
- Companies considered but left out because no official page could be retrieved during research: Hasura, Krutrim, LambdaTest
  (now TestMu) and Zepto. They can be added after a manual check.

## Record format

Each record is one startup plus the founder we suggest contacting (one flat JSON object).
The TypeScript definition is in `lib/types/startup.ts`.

| Field | Rule |
|---|---|
| `id` | Unique lowercase slug, e.g. `example-company` |
| `companyName`, `description`, `website`, `sector`, `headquarters` | Required. `website` must be the official `https://` site |
| `startupStage` | Required. Use `"Unknown"` if you could not verify it |
| `founderName`, `founderRole` | Required. Only people named on an official or credible public source |
| `founderLinkedIn` | `null`, or the person's public profile URL. Never scraped |
| `founderEmail` | **`null`** unless a real address is published by the person or company |
| `emailVerificationStatus` | `unknown` (default), `syntax_valid`, `mx_valid`, `verified`, `invalid`. Must be `unknown` if `founderEmail` is `null` |
| `skills` | Technologies and domains the company works with (used for matching) |
| `sourceUrls` | **Required, non-empty.** Every page you used to check the facts |
| `sourceNotes` | Required. One or two plain sentences on what each source confirmed |
| `lastVerifiedAt` | `null`, or `YYYY-MM-DD` of the day a person actually checked the record |

## How verified data will be added (manual process)

1. **Pick the company.** Choose startups relevant to software-engineering interns or freshers.
2. **Open the official website** and its About or Team page. Confirm the company description, location and the founder's name and role.
3. **Cross-check with a second public source** (reputable press, an official announcement, the founder's own public profile).
4. **Copy the facts by hand into a new record.** Write only what the sources say. If something cannot be confirmed, use `"Unknown"` or `null`. Never guess.
5. **List every page you used** in `sourceUrls` and summarise them in `sourceNotes`.
6. **Leave `founderEmail` as `null`** unless the address is published publicly by the founder or company. If you add one, keep `emailVerificationStatus` as `unknown` until a real check has been run, and only then update it.
7. **Set `lastVerifiedAt` to today's date** only once you have finished checking that record.
8. **Delete the placeholder records** once the real ones are in.
9. **Run the checks** (below). Fix any rejected record, then re-export the CSV.

Rules for sourcing: use only public information obtained lawfully. Do not scrape LinkedIn or any site against its terms.
Do not buy or bulk-collect contact lists. Do not invent or guess email addresses (for example `first@company.com`).

## Commands

```bash
npm run data:validate              # check data/startups.json, write nothing
npm run data:export                # check, then write data/startups.csv
npm run data:export -- --strict    # also reject PLACEHOLDER records (run this before deploying real data)
npm test                           # unit tests for the validator and CSV writer
```

The commands exit with an error if any record is rejected, so a broken dataset cannot be exported by accident.

## What the validator checks

Required fields are non-empty; `id` is a unique slug; `website` and every `sourceUrls` entry are `http(s)` URLs;
`sourceUrls` is a non-empty array; `founderEmail` is `null` or correctly formatted; the verification status never claims
more than the data supports; `lastVerifiedAt` is a real date that is not in the future and is never set on a placeholder.
Email format checking is syntax only: it does not prove the mailbox exists.

Warnings (record is still accepted): unknown field names (likely typos), sectors or stages outside the suggested lists,
empty `skills`, and an email that is present but unverified.

## CSV export

`data/startups.csv` is generated from the JSON. Do not edit it by hand. Arrays (`skills`, `sourceUrls`) are joined with ` | `,
`null` becomes an empty cell, and the file starts with a byte-order mark so Excel displays characters correctly.

## Why the app will not change when real data arrives

The app reads startups only through `lib/startups.ts`, which validates the JSON and exposes the accepted records.
Replacing the contents of `data/startups.json` is the only change needed.
