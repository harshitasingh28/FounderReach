import type { CandidateProfile } from "@/lib/types/profile";
import type { Startup } from "@/lib/types/startup";
import type { EmailStyle } from "@/lib/types/email";
import { matchStartup } from "@/lib/matching/match";
import { sectorId, sectorIds, skillKey, splitList } from "@/lib/matching/normalize";
import { extractSkills } from "@/lib/skills/extract-skills";

/**
 * Template-based cold email generator. NO AI MODEL IS USED.
 *
 * Every sentence is a fixed template with blanks. The blanks are only ever filled from two places:
 *   1. the candidate's saved profile (what the user typed or confirmed), and
 *   2. the verified startup record in data/startups.json.
 * If a fact is missing, the sentence that needs it is left out. Nothing is guessed.
 * The email never says a company is hiring, because that is not in the data.
 */

export interface GeneratedEmail {
  subject: string;
  body: string;
  personalization: string[]; // why each part is personal and where its facts came from
  omitted: string[]; // what was left out because the data was missing
  wordCount: number;
}

export const NAME_PLACEHOLDER = "[Your name]";
const TARGET_MAX_WORDS = 150;
const VARIANTS = 3; // how many wordings Regenerate cycles through

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const list = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** First sentence of a description, or null if it is too long to quote cleanly. */
function firstSentence(text: string): string | null {
  const match = text.trim().match(/^.*?[.!?](\s|$)/);
  const sentence = (match ? match[0] : text).trim();
  if (!sentence || countWords(sentence) > 28) return null;
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

/** The founder's first name, or null when we do not have a real name. */
function founderFirstName(startup: Startup): string | null {
  const name = startup.founderName.trim();
  if (!name || /^unknown$/i.test(name)) return null;
  return name.split(/\s+/)[0];
}

/** The profile project that shows the most of the startup's skills, plus the skills it really mentions. */
function pickProject(profile: CandidateProfile, matchedKeys: Set<string>) {
  const mine = new Set(profile.skills.map(skillKey));
  let best: { title: string; using: string[]; score: number } | null = null;
  for (const project of profile.projects) {
    const title = project.title.trim();
    if (!title) continue;
    const found = extractSkills(`${title}\n${project.description}`)
      .map((s) => s.name)
      .filter((name) => mine.has(skillKey(name))); // only skills the candidate also lists
    const score = found.filter((n) => matchedKeys.has(skillKey(n))).length;
    const using = [...found].sort((a, b) => Number(matchedKeys.has(skillKey(b))) - Number(matchedKeys.has(skillKey(a)))).slice(0, 3);
    if (!best || score > best.score) best = { title, using, score };
  }
  return best;
}

/** The candidate interest that matches the startup's sector, if any. */
function matchingInterest(profile: CandidateProfile, startup: Startup): string | null {
  const ids = new Set(sectorIds(startup.sector));
  const words = splitList(startup.sector).map((w) => w.toLowerCase());
  for (const interest of profile.careerInterests) {
    const id = sectorId(interest);
    if ((id && ids.has(id)) || words.includes(interest.trim().toLowerCase())) return interest;
  }
  return null;
}

/** Builds one email. `variant` picks between a few fixed wordings, so Regenerate gives a different (but still truthful) version. */
export function generateEmail(profile: CandidateProfile, startup: Startup, style: EmailStyle, variant = 0): GeneratedEmail {
  const v = ((variant % VARIANTS) + VARIANTS) % VARIANTS;
  const match = matchStartup(profile, startup);
  const company = startup.companyName;
  const personalization: string[] = [];
  const omitted: string[] = [];

  const name = profile.fullName.trim() || NAME_PLACEHOLDER;
  if (!profile.fullName.trim()) omitted.push("Your name is missing from the profile, so a [Your name] placeholder was used. Replace it before using the email.");
  const first = name.split(/\s+/)[0];

  // ---- facts (each one may be missing) ----
  const eduLine = profile.education.split("\n")[0].trim();
  const edu = eduLine && eduLine.length <= 100 ? ` (${eduLine})` : "";
  if (!edu) omitted.push("No short education line on your profile, so none was mentioned.");

  const founder = founderFirstName(startup);
  const matched = match.matchedSkills.slice(0, 4);
  const matchedKeys = new Set(match.matchedSkills.map(skillKey));
  const ownSkills = profile.skills.slice(0, 3);
  const project = pickProject(profile, matchedKeys);
  const interest = matchingInterest(profile, startup);
  const exp = profile.experience.find((e) => e.title.trim());
  const desc = firstSentence(startup.description);
  const role = profile.preferredRole.trim();

  // ---- sentences ----
  const intro =
    style === "professional"
      ? [`My name is ${name}${edu}.`, `I am ${name}${edu}, a candidate reaching out about ${company}.`, `Allow me to introduce myself: I am ${name}${edu}.`][v]
      : [`I'm ${name}${edu}.`, `Hi, I'm ${name}${edu}.`, `My name's ${name}${edu}.`][v];

  const why = desc
    ? (style === "professional"
        ? [`I came across ${company} and was interested in what you are building. ${desc}`, `I have been reading about ${company}. ${desc}`, `${company} stood out to me. ${desc}`][v]
        : [`I came across ${company} and your work caught my eye. ${desc}`, `I've been reading about ${company}. ${desc}`, `${company} stood out to me. ${desc}`][v])
    : `I came across ${company} and was interested in its work in ${startup.sector}.`;

  const interestLine = interest ? `This fits my interest in ${interest}.` : "";

  let skillsLine = "";
  if (matched.length) {
    skillsLine = style === "professional"
      ? `Some of my skills overlap with technologies associated with ${company}: ${list(matched)}.`
      : `I noticed some overlap with my skills: ${list(matched)}.`;
  } else if (ownSkills.length) {
    skillsLine = `I work with ${list(ownSkills)}.`;
  }

  const usingClause = project && project.using.length ? ` using ${list(project.using)}` : "";
  const projectLine = project ? (style === "professional" ? `I have built ${project.title}${usingClause}.` : `I've built ${project.title}${usingClause}.`) : "";
  const expLine = exp ? `My experience includes ${exp.title.trim()}.` : "";

  const ask = role
    ? (style === "professional"
        ? `I am looking for a ${role} role, and I would be grateful for a short conversation about whether ${company} might have a place for me, now or in the future.`
        : `I'm looking for a ${role} role. Would you be open to a quick chat about whether ${company} might have a place for me, now or later?`)
    : (style === "professional"
        ? `I would be grateful for a short conversation about internship opportunities at ${company}, now or in the future.`
        : `Would you be open to a quick chat about internship opportunities at ${company}, now or later?`);

  const thanks = style === "professional"
    ? ["Thank you for your time and consideration.", "Thank you for considering my message.", "Thank you for your time."][v]
    : ["Thanks so much for reading this.", "Thanks for taking a look.", "Thank you for your time!"][v];
  const signOff = style === "professional" ? "Best regards," : "Best,";
  const contact = profile.email.trim();
  if (!contact) omitted.push("No email address on your profile, so no contact line was added.");

  const greeting = style === "professional"
    ? (startup.founderName.trim() && !/^unknown$/i.test(startup.founderName.trim()) ? `Dear ${startup.founderName.trim()},` : "Hello,")
    : (founder ? `Hi ${founder},` : "Hello,");

  // ---- assemble, dropping optional sentences if the email is too long ----
  const optional: Record<string, string> = { experience: expLine, interest: interestLine, using: "" };
  const drop = new Set<string>();
  const assemble = () => {
    const para1 = [intro, why, drop.has("interest") ? "" : interestLine].filter(Boolean).join(" ");
    const projectText = project ? (drop.has("using") ? `${style === "professional" ? "I have built" : "I've built"} ${project.title}.` : projectLine) : "";
    const para2 = [skillsLine, projectText, drop.has("experience") ? "" : expLine].filter(Boolean).join(" ");
    const closing = [thanks, "", signOff, name, contact].filter((x, i) => x !== "" || i === 1).join("\n");
    return [greeting, para1, para2, ask, closing].filter(Boolean).join("\n\n");
  };
  let body = assemble();
  for (const key of ["experience", "interest", "using"]) {
    if (countWords(body) <= TARGET_MAX_WORDS) break;
    if (key in optional) { drop.add(key); body = assemble(); }
  }

  // ---- subject ----
  const subject = style === "professional"
    ? [`Internship enquiry at ${company}`, `Question about internships at ${company}`, `Internship interest in ${company}: ${name}`][v]
    : [`Hello from ${first}: interested in ${company}`, `Quick question about ${company}`, `${first} here, a note about ${company}`][v];

  // ---- explanation of where each part came from ----
  personalization.push(`The company name, sector and description come from the verified record for ${company} (sources are listed on its details page).`);
  if (desc) personalization.push(`The sentence about what ${company} does is quoted from its verified description.`);
  else omitted.push(`The ${company} description is too long to quote, so only its sector was mentioned.`);
  if (greeting !== "Hello,") personalization.push(`The greeting uses ${style === "professional" ? startup.founderName.trim() : founder}, the founder name in the dataset.`);
  else omitted.push("No verified founder name, so a plain greeting was used.");
  if (matched.length) personalization.push(`The skills ${list(matched)} are on your profile and also listed for ${company} in the dataset.`);
  else if (ownSkills.length) { personalization.push(`None of your skills match ${company}'s listed skills, so the email only states skills from your profile (${list(ownSkills)}).`); }
  else omitted.push("No skills on your profile, so no skills sentence was written.");
  if (project) personalization.push(`The project "${project.title}" is from your profile${project.using.length ? `; ${list(project.using)} appear in its description` : ""}.`);
  else omitted.push("No projects on your profile, so no project sentence was written.");
  if (interest && !drop.has("interest")) personalization.push(`Your interest in ${interest} matches ${company}'s sector (${startup.sector}).`);
  if (exp && !drop.has("experience")) personalization.push(`The experience line comes from your profile ("${exp.title.trim()}").`);
  personalization.push(role ? `The request uses your preferred role (${role}).` : "You have not set a preferred role, so the request asks about internship opportunities in general.");
  omitted.push("Hiring status, internship availability and any shared history with the founder are not in the data, so the email makes no claim about them.");
  if (drop.size) omitted.push("Some optional sentences were left out to keep the email near 150 words.");

  return { subject, body, personalization, omitted, wordCount: countWords(body) };
}
