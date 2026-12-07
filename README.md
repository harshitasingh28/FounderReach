# FounderReach

**Your next opportunity starts with the right conversation.**

FounderReach helps students and early-career engineers find Indian startups worth writing to and drafts an honest, personal cold email for each one. It was built as a take-home assignment inspired by the idea behind tools like Mapped, but for software-engineering internships at startups in India. It is an original implementation.

> **Demo mode is always on.** FounderReach never emails a founder. You can preview, edit, save and copy emails. A test email can be sent only to your own allow-listed address, and only if you configure SMTP yourself.

## Features

- **Resume upload and profile.** Drag and drop a text-based PDF. It is read in your browser and the fields are filled in for you to correct. You can also type everything by hand.
- **Startup dataset.** 18 hand-researched Indian startups, each with source links and notes (see [Data sourcing](#data-sourcing-and-verification)).
- **Explainable matching.** Every startup gets a 0 to 100 score with a visible breakdown of six weighted factors.
- **Discover.** Search, filter by sector, location and stage, sort by score or name, and open a details view with sources.
- **Email generator.** Two styles (professional, friendly), regenerate, edit, copy, save, update and delete drafts. Every email is labelled **template-generated, not AI-generated**, and explains why it is personalized.
- **Review and safe test send.** Validation, mark as reviewed, and a server-enforced test send to your own address.
- **Outreach tracker.** Eight statuses, notes, search, status filter, delete with confirmation. You control every status except two early automatic steps (see [Email safety](#email-safety)).
- **Dashboard.** Profile completion, verified startups, saved drafts, manual contact counts and recent activity, all calculated from data saved in your browser.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide icons, `pdfjs-dist` (PDF reading in the browser), `nodemailer` (optional test send), Vitest (tests). shadcn/ui-style components are written by hand in `components/ui/`. No database, no paid API and no AI model is used at runtime.

## Installation and running locally

Requires **Node.js 22 or newer**.

```bash
npm install
npm run dev        # http://localhost:3000
```

Then: **My background** (upload a resume) → **Discover** → **Generate email** → edit and **Save draft** → **Outreach tracker**.

Production build:

```bash
npm run build
npm start
```

## Environment variables

All optional. The app works fully without any of them. Copy `.env.example` to `.env.local` to enable the test send.

| Variable | Purpose |
|---|---|
| `TEST_EMAIL_ALLOWLIST` | Comma-separated list of your own addresses. The only recipients a test email may go to. Empty means test sending is off. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE` | Your SMTP server. If `SMTP_HOST` or `SMTP_FROM` is missing, the app answers "SMTP not configured." |

These are read only on the server (`app/api/test-send/route.ts`). They are never sent to the browser and must never be committed.

## How demo mode works

There is no code path that sends an email to a founder. The only sending feature is `POST /api/test-send`, and it refuses anything that is not on your own allow-list (see [Email safety](#email-safety)). Without SMTP settings, preview and copy still work, and the test send answers "SMTP not configured." It never reports success unless the SMTP server actually accepted the message.

## Resume privacy

- The PDF is read inside your browser with `pdfjs-dist`. It is **not uploaded** to any server or AI service, and the PDF itself is not stored.
- Only the profile you save is kept, in your browser's `localStorage`. Use **Delete profile** to remove it.
- Drafts and tracker entries are also stored in `localStorage`. Nothing is synced between devices.
- Scanned or image-only PDFs are not supported (no OCR). Password-protected PDFs are rejected with a clear message.

## Startup matching methodology

`score = Σ (weight × how well the factor matched, from 0 to 1)`, rounded to a whole number from 0 to 100.

| Factor | Weight | How it is judged |
|---|---|---|
| Skills | 35 | Share of the startup's listed skills that you have (spelling variants such as "ReactJS" and "React" count as one) |
| Project relevance | 25 | 70% how many of its skills your projects use, 30% how many words of its description appear in your projects |
| Career interests | 15 | An interest matches the sector (including synonyms) for full credit, or appears only in the description for half |
| Industry experience | 10 | Industry words (for example "payments") in your projects and experience |
| Location | 10 | City match with old names handled (Bangalore = Bengaluru) and Delhi NCR as one area. "Remote" earns half |
| Startup stage | 5 | Same stage full, neighbouring stage half |

A factor that cannot be judged because data is missing on either side earns **0 points** and is shown as "Not evaluated", so missing data never raises a score. A match is marked "Limited data" when fewer than 70 of the 100 points could be judged. The code is in `lib/matching/`.

## Email generation methodology

Emails come from **fixed templates**, not an AI model (`lib/email/generate.ts`). Each blank is filled only from your saved profile or the verified startup record. If a fact is missing, the sentence that needs it is left out. The generator:

- never says a company is hiring or has internships, because that is not in the data;
- never invents a shared experience, an achievement or a company fact;
- names only skills that are on your profile, and only quotes the company's verified description;
- targets 100 to 150 words and drops optional sentences if the email runs long;
- uses a visible `[Your name]` placeholder if your name is missing, and blocks "mark as reviewed" until it is replaced;
- lists "Why this email is personalized" and "Left out on purpose" next to every email.

**Regenerate** cycles through three fixed wordings. It is deterministic, so the same inputs always give the same email.

## Email safety

- There is no bulk sending, no automatic follow-up and no sending to founders.
- `app/api/test-send/route.ts` and `lib/email/test-send-policy.ts` enforce, **on the server**: explicit confirmation; exactly one recipient; recipient must be in `TEST_EMAIL_ALLOWLIST`; any founder email in the dataset is always refused; a single-line subject (no header injection); "SMTP not configured." when settings are missing.
- Test emails are subject-prefixed `[FounderReach TEST]` and carry a footer saying they were not sent to any founder.
- SMTP errors are never returned in detail to the browser, so credentials cannot leak.
- The tracker never sets Contacted, Replied, Interview, Rejected or Archived by itself. Only "Reviewed" (when you mark a draft reviewed) and "Test Sent" (when the SMTP server accepted a test) can change automatically.

## Data sourcing and verification

`data/startups.json` holds 18 startups last checked on **2026-12-06**. Each record was checked against the company's own website or official page and at least one independent public source, listed in its `sourceUrls` and explained in `sourceNotes`. Founder emails are all `null`, LinkedIn URLs are all `null`, and stage is `Unknown` unless a source named it. Full details, including what was left out and why, are in [`data/README.md`](data/README.md). To add a startup, follow the checklist there, then run `npm run data:validate` and `npm run data:export`.

## Project structure

```
app/                  Pages (landing, dashboard, onboarding, discover, drafts, review, tracker) and app/api/test-send
components/           UI: ui/ (primitives), discover/, onboarding/, review/, drafts/, tracker/, dashboard/
lib/matching/         Matching engine and Discover filtering
lib/email/            Template generator, validation, drafts, workflow, test-send policy
lib/tracker/          Tracker rules
lib/resume/, skills/  PDF reading, resume parsing, skills catalogue
lib/profile/          Profile rules and storage
lib/storage/          Small localStorage list helper
data/                 startups.json, startups.csv, data README
scripts/              Dataset validation and CSV export
schema.sql            PROPOSED PostgreSQL schema (not used)
methodology.md        Assignment methodology document
```

## Testing

```bash
npm test                 # all unit tests (Vitest)
npm run lint
npm run data:validate    # checks data/startups.json
npm run data:export      # validates, then writes data/startups.csv
npm run build
```

Manual check: upload a resume, save the profile, open Discover, choose **Generate email** on a startup, edit and save, open **Email drafts**, mark as reviewed, then change a status and add a note in the **Outreach tracker**. To try the test send, set the variables above and send to your own address.

## Deployment (Vercel)

1. Push this repository to GitHub.
2. In Vercel choose **Add New → Project**, import the repository and keep the defaults (Next.js is detected).
3. Click **Deploy**. No environment variables are required.
4. Optional: add `TEST_EMAIL_ALLOWLIST` and the `SMTP_*` variables under **Settings → Environment Variables** to enable the test send on the hosted site. Without them the hosted app still works and test send answers "SMTP not configured."

Check Vercel's current plan terms before any commercial use. The Hobby plan is meant for personal projects.

## Known limitations

- **No hosted accounts or sync.** Everything is in one browser. Clearing site data deletes it. Supabase and `schema.sql` are proposed only.
- **No founder email finding.** No email was discovered or verified. The method is described in `methodology.md` and is not implemented.
- **Small dataset.** 18 startups. Many have no stated tech stack, so their skills are empty and the skills factor is "Not evaluated" for them. Several India-founded companies list US headquarters. Some sources disagree and are flagged in the notes.
- **Matching is word-based.** It does not understand meaning, so unusual wording can be under-scored.
- **Resume parsing is rule-based.** No OCR. Two-column layouts may read out of order. Always check the extracted fields.
- **Not built:** the Settings page, a full founder profile page, the dashboard "recommended founders" list, and any AI-written emails (the optional Ollama idea was not implemented).

## Future improvements

See the last section of [`methodology.md`](methodology.md).
