/**
 * The list of skills FounderReach recognises. Extraction can only ever return a skill that is in this file,
 * and only when one of its `aliases` appears in the resume text. To support a new skill, add a line here.
 *
 *  - aliases are written in lowercase and matched ignoring case
 *  - capitalized: true is used for words that are also ordinary English ("react", "swift", "rust", "ruby", "dart").
 *    These only count when the resume writes them with a capital first letter ("React", "Swift", "REACT").
 *
 * Deliberately NOT included: "C", "R" and "Go" on their own. They match ordinary letters and words
 * ("Go to market"), which would invent skills. Go is recognised only as "Golang".
 */
export type SkillCategory = "Language" | "Frontend" | "Backend" | "Database" | "Cloud & DevOps" | "Data & AI" | "Tools" | "Mobile";

export interface SkillDefinition {
  name: string;
  category: SkillCategory;
  aliases: string[];
  capitalized?: boolean; // the first letter must be uppercase in the resume
}

const s = (name: string, category: SkillCategory, aliases: string[], capitalized = false): SkillDefinition =>
  ({ name, category, aliases, ...(capitalized ? { capitalized } : {}) });

export const SKILL_CATALOG: SkillDefinition[] = [
  // Languages
  s("JavaScript", "Language", ["javascript", "ecmascript"]),
  s("TypeScript", "Language", ["typescript"]),
  s("Python", "Language", ["python"]),
  s("Java", "Language", ["java"]),
  s("C++", "Language", ["c++"]),
  s("C#", "Language", ["c#"]),
  s("SQL", "Language", ["sql"]),
  s("PHP", "Language", ["php"]),
  s("Kotlin", "Language", ["kotlin"]),
  s("Swift", "Language", ["swift"], true),
  s("Go", "Language", ["golang"]),
  s("Rust", "Language", ["rust"], true),
  s("Ruby", "Language", ["ruby"], true),
  s("Dart", "Language", ["dart"], true),
  s("Bash", "Language", ["bash", "shell scripting"]),
  s("HTML", "Frontend", ["html", "html5"]),
  s("CSS", "Frontend", ["css", "css3"]),
  // Frontend
  s("React", "Frontend", ["react", "react.js", "reactjs"], true),
  s("Next.js", "Frontend", ["next.js", "nextjs"]),
  s("Vue.js", "Frontend", ["vue.js", "vuejs", "vue"]),
  s("Angular", "Frontend", ["angular", "angularjs"]),
  s("Redux", "Frontend", ["redux"]),
  s("Tailwind CSS", "Frontend", ["tailwind css", "tailwindcss", "tailwind"]),
  s("shadcn/ui", "Frontend", ["shadcn/ui", "shadcn"]),
  s("Three.js", "Frontend", ["three.js", "threejs"]),
  s("Bootstrap", "Frontend", ["bootstrap"]),
  // Mobile
  s("React Native", "Mobile", ["react native"]),
  s("Flutter", "Mobile", ["flutter"]),
  s("Android", "Mobile", ["android"]),
  // Backend
  s("Node.js", "Backend", ["node.js", "nodejs"]),
  s("Express.js", "Backend", ["express.js", "expressjs"]),
  s("Django", "Backend", ["django"]),
  s("Flask", "Backend", ["flask"]),
  s("FastAPI", "Backend", ["fastapi"]),
  s("Spring Boot", "Backend", ["spring boot", "springboot"]),
  s("GraphQL", "Backend", ["graphql"]),
  s("REST APIs", "Backend", ["rest api", "rest apis", "restful api", "restful apis", "restful"]),
  s("WebSockets", "Backend", ["websocket", "websockets", "socket.io"]),
  s("Prisma", "Backend", ["prisma"]),
  // Databases
  s("MongoDB", "Database", ["mongodb", "mongo db"]),
  s("PostgreSQL", "Database", ["postgresql", "postgres"]),
  s("MySQL", "Database", ["mysql"]),
  s("SQLite", "Database", ["sqlite"]),
  s("Redis", "Database", ["redis"]),
  s("Firebase", "Database", ["firebase"]),
  s("Supabase", "Database", ["supabase"]),
  // Cloud & DevOps
  s("AWS", "Cloud & DevOps", ["aws", "amazon web services"]),
  s("Google Cloud", "Cloud & DevOps", ["google cloud", "gcp"]),
  s("Azure", "Cloud & DevOps", ["azure"]),
  s("Docker", "Cloud & DevOps", ["docker"]),
  s("Kubernetes", "Cloud & DevOps", ["kubernetes", "k8s"]),
  s("CI/CD", "Cloud & DevOps", ["ci/cd", "ci cd"]),
  s("Linux", "Cloud & DevOps", ["linux"]),
  s("Vercel", "Cloud & DevOps", ["vercel"]),
  // Data & AI
  s("Machine Learning", "Data & AI", ["machine learning"]),
  s("Deep Learning", "Data & AI", ["deep learning"]),
  s("NLP", "Data & AI", ["nlp", "natural language processing"]),
  s("Computer Vision", "Data & AI", ["computer vision"]),
  s("TensorFlow", "Data & AI", ["tensorflow"]),
  s("PyTorch", "Data & AI", ["pytorch"]),
  s("scikit-learn", "Data & AI", ["scikit-learn", "scikit learn", "sklearn"]),
  s("Pandas", "Data & AI", ["pandas"]),
  s("NumPy", "Data & AI", ["numpy"]),
  s("OpenCV", "Data & AI", ["opencv"]),
  s("LangChain", "Data & AI", ["langchain"]),
  s("Power BI", "Data & AI", ["power bi", "powerbi"]),
  s("Tableau", "Data & AI", ["tableau"]),
  // Tools & CS fundamentals
  s("Git", "Tools", ["git"]),
  s("GitHub", "Tools", ["github"]),
  s("Postman", "Tools", ["postman"]),
  s("Figma", "Tools", ["figma"]),
  s("Jest", "Tools", ["jest"]),
  s("Cypress", "Tools", ["cypress"]),
  s("Selenium", "Tools", ["selenium"]),
  s("Jira", "Tools", ["jira"]),
  s("Data Structures", "Tools", ["data structures", "dsa"]),
  s("Algorithms", "Tools", ["algorithms"]),
  s("Object-Oriented Programming", "Tools", ["object-oriented programming", "object oriented programming", "oop", "oops"]),
];
