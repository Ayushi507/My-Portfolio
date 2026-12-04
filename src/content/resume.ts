// Portfolio content sourced from Ayushi Raj's resume.
export const profile = {
  name: "Ayushi Raj",
  role: "Software Developer — Full-Stack & AI",
  location: "Bihar, India (Open to Remote)",
  email: "ayushi29507@gmail.com",
  phone: "+91-8709852305",
  website: "https://ayushiraj.me",
  github: "https://github.com/Ayushi507",
  linkedin: "https://www.linkedin.com/in/alrya404/",
  summary:
    "Full-Stack Developer building web applications, browser extensions, and AI tools with React, Next.js, TypeScript, and Python. Co-built Stride, shipping its live resume-scoring studio and the StridePilot Chrome extension for one-click job application autofill. Cares about clean UI, fast page loads, and practical security.",
};

export const skills: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Java", "C#", "SQL", "HTML5/CSS3"] },
  { group: "Frontend & UI", items: ["React 19", "Next.js 16", "Redux", "Zustand", "Tailwind CSS", "Monaco Editor"] },
  { group: "AI & Automation", items: ["Google GenAI SDK", "Multi-LLM Routing", "Chrome Extensions (MV3)", "Shadow DOM", "Playwright", "Puppeteer"] },
  { group: "Backend & APIs", items: ["Node.js", "Express.js", "FastAPI", ".NET Core Web API", "REST APIs"] },
  { group: "Data", items: ["Turso LibSQL", "SQLite", "PostgreSQL", "MongoDB", "Redis 7", "Prisma ORM", "ChromaDB"] },
  { group: "Security & Testing", items: ["Web Crypto (AES-GCM, PBKDF2)", "HMAC-SHA256", "JWT", "Vitest", "PyTest", "xUnit", "Docker", "Git"] },
];

export const projects = [
  {
    title: "Stride",
    tagline: "AI Career Platform & StridePilot Extension",
    stack: ["Next.js 16", "React 19", "Chrome MV3", "Gemini API"],
    role: "Co-Developer & Lead Frontend Architect",
    live: "https://astrework.app/",
    github: "https://github.com/Ayushi507/Stride-Career-Engine",
    points: [
      "Client-side ATS match engine and Gemini-powered scoring studio grading live job posts in under a second.",
      "StridePilot: isolated Shadow-DOM HUD with HMAC-SHA256 auth that autofills Greenhouse, Lever and Ashby forms in ~15 seconds.",
      "React 19 + Zustand workspace with live resume audits and a single-page A4 print layout with zero layout shift.",
    ],
  },
  {
    title: "Astra Vision",
    tagline: "Interactive Code Sandbox & AST Visualizer",
    stack: ["React", "Monaco", "FastAPI", "ChromaDB"],
    role: "Builder",
    live: "https://astra-vision-chi.vercel.app/",
    github: "https://github.com/Ayushi507/Astra_vision",
    points: [
      "Browser-based code analysis studio pairing Monaco Editor with an interactive dependency-graph canvas.",
      "Streaming FastAPI + Tree-Sitter endpoints highlight syntax nodes and call paths in under 200ms.",
      "Natural-language repository search backed by ChromaDB vector embeddings.",
    ],
  },
  {
    title: "Alyra Lock",
    tagline: "Zero-Knowledge Password Vault",
    stack: ["React", "TypeScript", "Web Crypto", "Express"],
    role: "Builder",
    live: "https://alyra-lock.vercel.app/",
    github: "https://github.com/Ayushi507/Zero-knowledge-password-manager-",
    points: [
      "Master keys derived strictly in browser memory — raw credentials never hit the server.",
      "AES-GCM 256-bit with 600,000-iteration PBKDF2, keys wiped from state on idle lock.",
      "Instant vault search, strength checks and JWT-authenticated sync in under 200ms.",
    ],
  },
];

export const experience = [
  { org: "Commonwealth Bank", title: "Software Development Simulation", date: "June 2026", outcome: "Modernized the React/Redux Goal Manager with debounced handlers and strict financial validation; 0% layout shift." },
  { org: "Y Combinator · Shiptivity", title: "Software Development Simulation", date: "June 2026", outcome: "Memoized Kanban cards and fixed drag events — 30% fewer re-renders, smooth 60 FPS across 500+ items." },
  { org: "Walmart USA", title: "Advanced Software Development Simulation", date: "May 2026", outcome: "Designed a 3NF SQLite schema and Python validators, eliminating 100% of duplicate inventory SKUs." },
];

export const education = {
  degree: "Bachelor of Computer Applications (BCA)",
  school: "Amity University Noida",
  years: "2025 – 2028",
  coursework: ["DSA", "DBMS", "Operating Systems", "Computer Networks", "OOP"],
};
