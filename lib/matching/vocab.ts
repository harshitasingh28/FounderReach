/**
 * Small, fixed word lists the matcher uses. They are plain data, so you can read and extend them.
 * Nothing here is learned or guessed: a match only happens when the words really appear.
 */

/** Ways people write each sector. Used to compare career interests with a startup's sector. */
export const SECTOR_SYNONYMS: Record<string, string[]> = {
  ai: ["ai", "artificial intelligence", "machine learning", "ml", "deep learning", "genai", "generative ai", "llm", "nlp", "data science"],
  saas: ["saas", "software as a service", "b2b software", "cloud software"],
  fintech: ["fintech", "finance", "financial services", "payments", "banking", "insurtech", "wealth"],
  devtools: ["developer tools", "devtools", "dev tools", "developer tooling", "developer platform", "developer experience", "devops", "infrastructure"],
  enterprise: ["enterprise software", "enterprise", "b2b enterprise"],
  healthtech: ["healthtech", "health tech", "healthcare", "digital health", "medtech"],
  edtech: ["edtech", "ed tech", "education", "e-learning", "learning platform"],
  ecommerce: ["e-commerce", "ecommerce", "e commerce", "retail", "retail tech", "commerce", "marketplace"],
};

/** Words that show up in a project or job description when someone has worked in a sector. */
export const SECTOR_KEYWORDS: Record<string, string[]> = {
  ai: ["ai", "artificial intelligence", "machine learning", "deep learning", "nlp", "llm", "neural", "computer vision", "chatbot", "generative", "data science"],
  saas: ["saas", "crm", "subscription", "b2b", "workflow", "automation", "dashboard", "multi-tenant"],
  fintech: ["payment", "payments", "fintech", "banking", "bank", "finance", "financial", "wallet", "upi", "lending", "trading", "investment", "insurance", "ledger", "transaction", "transactions"],
  devtools: ["developer", "developers", "devtools", "api", "apis", "sdk", "cli", "open source", "testing", "debugging", "ci/cd", "deployment", "observability"],
  enterprise: ["enterprise", "erp", "payroll", "compliance", "procurement", "analytics", "integration", "b2b"],
  healthtech: ["health", "healthcare", "medical", "patient", "clinic", "hospital", "doctor", "diagnostic", "telemedicine", "pharmacy", "wellness"],
  edtech: ["education", "learning", "student", "students", "course", "courses", "tutor", "teaching", "exam", "school", "curriculum"],
  ecommerce: ["ecommerce", "e-commerce", "shopping", "cart", "checkout", "retail", "marketplace", "inventory", "orders", "delivery", "catalog", "seller"],
};

/** Old and new names for the same Indian city. Keys and values are lowercase. */
export const CITY_ALIASES: Record<string, string> = {
  bangalore: "bengaluru", gurgaon: "gurugram", bombay: "mumbai", "navi mumbai": "mumbai", madras: "chennai",
  calcutta: "kolkata", poona: "pune", "new delhi": "delhi",
};

/** Cities that count as the same area (Delhi NCR). */
export const NCR_CITIES = ["delhi", "gurugram", "noida", "ghaziabad", "faridabad", "greater noida", "ncr", "delhi ncr"];

/** Words that mean "I do not mind where". We cannot confirm a startup is remote-friendly, so these earn partial credit. */
export const OPEN_LOCATION_WORDS = ["remote", "anywhere", "flexible", "any location", "open to relocate", "pan india", "india"];

/** Startup stages from earliest to latest. Used to treat neighbouring stages as a partial match. */
export const STAGE_ORDER = ["preseed", "seed", "seriesa", "seriesb", "seriesc+", "growth", "public"];

/** Very common words ignored when comparing a startup description with project text. */
export const STOP_WORDS = new Set([
  "about", "their", "which", "company", "companies", "platform", "provides", "provide", "helps", "helping", "india", "indian",
  "startup", "startups", "built", "building", "business", "businesses", "solutions", "solution", "software", "products", "product",
  "services", "service", "customers", "customer", "users", "world", "across", "through", "using", "based", "offers", "leading",
  "largest", "millions", "other", "these", "those", "while", "where", "modern", "simple", "teams", "tools", "technology",
  "technologies", "digital", "online", "global", "focused", "designed", "enable", "enables", "allows", "great", "make", "makes",
  "making", "first", "since", "founded", "works", "working", "worked", "projects", "project", "application", "applications",
  "system", "systems", "create", "created", "develop", "developed", "development", "implemented", "features", "feature",
]);
