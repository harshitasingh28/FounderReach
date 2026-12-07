# FounderReach: Methodology

This document explains what was built, how, and why. Throughout, **Implemented** means it exists in the code and was run. **Proposed** means it is a plan only and was not built.

## Approach

**The problem as understood.** A student looking for a software-engineering internship at a startup has three hard steps: finding the right companies, working out who to write to and why, and writing something short and true instead of a generic message. The brief describes a tool, similar to Mapped, that takes the user's background, ranks relevant people, explains why each one fits, and drafts a personalised email the user reviews before sending. The brief also says never to email real founders during the assignment, so the product must be useful without sending anything.

**What was built (Implemented).** FounderReach is a web app with this flow:

1. Upload a resume PDF (read in the browser) or type a profile, then edit every field.
2. Discover 18 verified Indian startups, ranked by an explainable score.
3. Open a startup to see its facts, sources and score breakdown.
4. Generate a template-based email in two styles, edit it, save it and copy it.
5. Review it, mark it reviewed, and optionally send a test to the user's own address.
6. Track each conversation with a status and notes.

**From a minimal brief to a product.** The brief gave five screens and a few constraints. The decisions that shaped the product were: (1) honesty over polish, meaning no invented founders, emails or company facts, and no fake "sent" status; (2) free and key-less, meaning no paid APIs and no AI model at runtime, which also makes hosting trivial; (3) everything explainable, meaning every score and every sentence in an email can be traced to a source; and (4) safety by construction, meaning there is no code path that emails a founder. The work was built in phases (scaffold, dataset, resume and profile, matching, verified data, emails, tracker, documentation), each tested before the next.

## Data sourcing

**What was built (Implemented).** `data/startups.json` contains 18 startups: Atlan, BrowserStack, Cashfree Payments, Chargebee, CleverTap, Darwinbox, Freshworks, Fynd, Groww, Juspay, Meesho, MoEngage, Postman, Razorpay, Rocketlane, Sarvam AI, Whatfix and Zluri. A validator (`lib/validators/startup-validator.ts`) rejects records without sources, with invalid emails or dates, or that still contain placeholder text. A CSV export is generated from the JSON.

**How they were chosen.** Candidates came from the brief's example list and from other well-known Indian product companies in SaaS, AI, developer tools and fintech, because those teams tend to have engineering-heavy work that suits software interns. A company was kept only if its own website or an official page (About, leadership, investor relations, press release or developer docs) could be retrieved **and** at least one independent public source agreed. Companies where no official page could be retrieved during research were left out rather than included on weaker evidence: Hasura, Krutrim, LambdaTest (now TestMu) and Zepto.

**Rules followed.**
- Only public information. No LinkedIn pages were visited or scraped, and no site was scraped in bulk.
- `founderEmail` is `null` and `emailVerificationStatus` is `unknown` for every record. `founderLinkedIn` is `null` for every record.
- Stage is `Unknown` unless a source named the round or status.
- Skills are listed only where a source supports them, for example the official SDK lists in the developer docs of Razorpay, Chargebee, CleverTap and MoEngage. Eight companies have no stated tech stack, so their skills are empty.
- No hiring status or internship availability is recorded.
- Every record has 4 to 6 source URLs, a plain-English source note and a `lastVerifiedAt` date (2026-12-06).

**Honest caveats.** The research was done with an AI assistant using web search. The facts should be spot-checked by a person before anyone relies on them. Several companies were founded in India but now list a US headquarters (Postman, Chargebee, Atlan, MoEngage, CleverTap, Freshworks), so the record follows what the sources say and notes the India origin. Where sources disagreed (CleverTap, Zluri, Atlan headquarters) the note says so. Founder roles can change (Freshworks is dated May 2024; Whatfix's CEO change is dated September 2026).

## Email-finding method

**Status: Proposed. Nothing in this section is implemented.** No founder email was found, guessed or verified in this project. The syntax check on the `founderEmail` field is the only part that exists, and it only checks format.

**Proposed process.**

1. **Find the founder** from the company's official team page and credible public sources.
2. **Look for a publicly listed professional contact** (the company's contact page, a published founder address).
3. **If none exists, use permitted discovery.** Options are a domain-based finder with a free tier (for example Hunter), or contact data obtained lawfully. Do not buy contact lists, and do not bulk-scrape addresses.
4. **Check syntax.** Reject malformed addresses.
5. **Check the domain's MX records.** This shows the domain can receive email. It does **not** prove that a particular mailbox exists.
6. **Verify with a reputable verification service**, where its terms allow it.
7. **Record the result and a timestamp**, using the statuses already in the schema (`unknown`, `syntax_valid`, `mx_valid`, `verified`, `invalid`).

**Rules that would apply.** A valid syntax or a passing MX check alone must never be recorded as "verified". Verification results must never be invented. If an address cannot be confirmed it stays `null`. Any contact discovery should respect consent and opt-out, and a legal review of data-protection rules (for example India's Digital Personal Data Protection Act, and GDPR for EU contacts) is needed before running it at scale. That review was not done here.

**Cost per 1,000 founders** is in the Costs section.

## Matching and personalisation

**Matching (Implemented).** Each startup gets `score = Σ (weight × match, 0 to 1)`, rounded to 0 to 100.

| Factor | Weight | Judged by |
|---|---|---|
| Skills | 35 | Share of the startup's listed skills the candidate has, with spelling variants treated as one skill |
| Project relevance | 25 | 70% how many of its skills the projects use, 30% shared words with its description |
| Career interests | 15 | Interest matches the sector (with synonyms), or appears only in the description (half) |
| Industry experience | 10 | Industry words in projects and experience |
| Location | 10 | City match (old names handled, Delhi NCR as one area), "remote" earns half |
| Startup stage | 5 | Same stage full, neighbouring stage half |

If a factor cannot be judged because data is missing on either side, it earns 0 points and is shown as "Not evaluated". Missing data therefore never raises a score, and 100 requires every factor to match fully. A result is flagged "Limited data" when fewer than 70 of the 100 points could be judged. Every card shows the full breakdown and the reasons. No score is random, and the same inputs always give the same score.

**Personalisation (Implemented).** Emails are built from fixed templates, not an AI model. Blanks are filled only from the user's saved profile or the verified startup record. The design rules that keep each email true:

- If a fact is missing, the sentence that needs it is omitted.
- The email never says a company is hiring and never claims a shared history with the founder.
- Skills named must be on the user's profile. A project's skills are limited to ones the project text mentions and the profile lists.
- Only the company's verified description is quoted, and a description that is too long is replaced by the sector.
- A missing name becomes a visible `[Your name]` placeholder, and the draft cannot be marked reviewed until it is replaced.
- Next to every email, "Why this email is personalized" lists where each part came from, and "Left out on purpose" lists what was omitted.
- Two styles (professional, friendly) and three wordings per style (Regenerate), all deterministic.

These rules were checked with unit tests, for example that every skill named in an email is on the profile.

## Tools and AI used

- **AI coding assistant.** Claude (by Anthropic) was used as a coding and research assistant: it wrote most of the code, tests and documentation under direction, ran lint, tests and builds in a sandbox, and gathered the startup facts through web search. All of that output should be reviewed by the author.
- **At runtime, no AI.** No language model, embedding model or paid API is used. The app needs no API keys. The optional Ollama idea from the planning stage was **not** implemented.
- **Free and open-source libraries.** Next.js, React, TypeScript, Tailwind CSS, Lucide icons, `pdfjs-dist` (PDF text), `nodemailer` (test send), Vitest (unit tests).
- **Testing tools (not part of the product).** Playwright (headless browser checks) and a local mock SMTP server were used in the sandbox to confirm the real UI flow and that the test-send feature sent exactly one message to the allowed address and nothing to blocked ones.
- **Pricing research.** Web search of public vendor pricing pages (see Costs).

## Tech stack and architecture

**Stack.** Next.js 16 (App Router), React, TypeScript, Tailwind CSS, `pdfjs-dist`, `nodemailer`, Vitest.

**How the parts fit.**

```
Browser
  Resume PDF --pdf.js (in browser)--> rule-based parser --> editable profile --> localStorage
  data/startups.json (validated) --> matching engine (pure functions) --> Discover page
  Profile + startup --> email generator (pure templates) --> editor --> drafts (localStorage)
  Drafts --> tracker (localStorage, status rules)
Server (only one route)
  POST /api/test-send --> policy checks --> SMTP (only if configured) --> your own address
```

**Why these choices.**
- **Static JSON plus browser storage** means no database, no accounts and no secrets, so it deploys free and is easy to explain. The trade-off is that data lives in one browser.
- **Pure functions** for parsing, matching, email generation and tracker rules make the core logic easy to test and explain (about 170 unit tests).
- **A single server route**, kept small and heavily checked, because it is the only place that can send mail. Its rules are enforced on the server, so changing the page cannot bypass them.
- **A validator on the dataset** so a record without sources, with an invalid email, or with placeholder text can never reach the UI.
- **Proposed:** a PostgreSQL schema (`schema.sql`) shows how the same data could move to a database. It is not used.

## Costs

**Cost to run today (Implemented).** About $0 in cash. There is no database, no paid API and no AI model. Hosting on a free Vercel plan is enough for a demo. Check Vercel's current terms before any commercial use, because its free plan is meant for personal projects. Hosting costs were not researched beyond that.

**Cost per 1,000 founders for finding and verifying emails (Proposed, not built).** Prices below are published list prices found in December 2026 and will change. Figures marked "assumption" are estimates, not measurements.

| Part | Estimate | Basis |
|---|---|---|
| Data sourcing | $0 cash. About 80 to 250 person-hours per 1,000 founders | Public pages are free. The hours are an **assumption** of 5 to 15 minutes per founder. Multiply by your hourly rate. |
| Email discovery | About 600 to 800 Hunter credits | Hunter's help center says 1 credit = 1 email found. The 60 to 80% find rate is an **assumption**. |
| Verification | About 300 to 400 Hunter credits if verified with Hunter, or $8 to $39 for a separate verifier | Hunter charges 0.5 credit per verification (help.hunter.io). ZeroBounce's pay-as-you-go minimum is $39 for 2,000 credits, about $12.90 per 1,000 at 10,000 credits (zerobounce.net, plus a comparison site). Bouncer lists $8 for 1,000 credits on its own site. |
| Plan needed | $34 to $49 for one month | Hunter's Starter plan gives 2,000 credits a month, listed at $49 monthly or $34 a month billed yearly on secondary 2026 pricing guides. Hunter's free plan (50 credits) is far too small. Credits reset monthly, so this assumes one month. |
| Engineering and hosting | $0 to about $20 a month, an **assumption** | A small scheduled job and a database on free or low-cost tiers. One-time engineering effort is not priced. |

**Summary.** For 1,000 founders, expect roughly **$34 to $49** in tool fees if Hunter does both finding and verifying, or roughly **$90** if a separate verifier is added, **plus the human time** for sourcing and review. Both are estimates built on stated assumptions.

**At scale.** Fees grow roughly linearly with volume, and verifier prices drop with larger volumes (ZeroBounce lists about $3.20 per 1,000 at 1,000,000 credits). The larger costs would be data freshness (re-checking records), human review and legal and consent handling, not the tools.

## Limitations and trade-offs

**Does not work yet or was cut.**
- No founder emails exist in the data. Email finding and verification are only a plan.
- No hosted accounts or sync. Data lives in one browser, and clearing site data removes it.
- No OCR for scanned resumes. Two-column resumes may be read out of order.
- The Settings page, a full founder profile page and a "recommended founders" list on the dashboard were not built.
- No AI-written emails. The optional local-model idea was dropped to keep the hosted app dependency-free.

**Data limits.**
- Only 18 startups, and the dataset was researched with AI assistance, so it needs a human spot-check.
- Eight companies have empty skills because no source states their stack, so the skills factor is "Not evaluated" for them.
- Stage is `Unknown` for many. Some headquarters are in the US. Some sources disagree.

**Product trade-offs.**
- **Honesty over reach.** Omitting unverified facts makes emails slightly less specific, but every sentence is true.
- **Word-based matching** is explainable and free, but it does not understand meaning, so unusual wording can be under-scored.
- **Browser storage** is simple and private, but not durable across devices.
- **Safety over convenience.** The test send needs a server allow-list and SMTP settings, so it is off by default.

## Beyond the product (brownie points)

**Where I would take it.** The goal is not to send more email. It is to help a student write fewer, better, truer emails and learn from the replies. The product should measure reply quality, not volume.

**What I would add, in priority order (impact versus effort).**

| Priority | Idea | Impact | Effort |
|---|---|---|---|
| 1 | Data freshness tracking: re-verify records on a schedule and show a "last checked" badge | High | Medium |
| 2 | Internship and openings signals from official careers pages, respecting site terms | High | Medium |
| 3 | Ethical email discovery and verification pipeline with provenance, consent and opt-out | High | High |
| 4 | Outreach analytics and experiments (which style gets replies) | Medium | Medium |
| 5 | Reply classification to suggest follow-up timing (assistive, never automatic) | Medium | Medium |
| 6 | Resume-to-job-description fit analysis | Medium | Medium |
| 7 | Accounts and sync with PostgreSQL (the proposed schema) | Medium | Medium |
| 8 | Funding and growth signals from credible sources | Medium | Medium |
| 9 | Browser extension to capture a company page | Low to medium | High |

**How I would engineer it to scale.**
- **PostgreSQL** with indexes on user and score, and on draft and tracker queries (see `schema.sql`).
- **Background jobs and a queue** for re-verification and enrichment, with retries.
- **Caching** of ranked results per profile version, and **rate limiting** on any server route that touches email.
- **Data-source adapters**: one small module per source, so each source's terms, freshness and trust level are handled in one place.
- **Observability**: structured logs and metrics for data freshness, test-send outcomes and error rates.
- **Human review** for any new dataset record and for any contact data before it is used.
- **Privacy controls**: consent records, opt-out and deletion, and data minimisation.

**Direction as a founder or product owner.** Treat trust as the product. Keep a human in the loop on every message, never automate bulk outreach, and make every claim in an email traceable. Partner with colleges and student groups for distribution, and let reply rate and student feedback decide what to build next.
