export type ProjectCategory = "All" | "Development" | "QA & Automation";

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  category: Exclude<ProjectCategory, "All">;
  tags: string[];
  summary: string;
  outcome: string;
  repoUrl?: string;
  liveUrl?: string;
  isPrivateRepo?: boolean;
}

export interface PipelineStage {
  id: string;
  step: string;
  label: string;
  command: string;
  detail: string;
  status: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  context: string;
  summary: string;
}

export const SITE_PROFILE = {
  brand: "emcore",
  domain: "emcore.top",
  name: "Min Khant Kyaw",
  roleLabel: "DEVELOPER & QA ENGINEER",
  headline: "Crafting web systems built to hold up.",
  approachStatement:
    "Self-taught developer and QA engineer with a B.A. in English — combining clear communication, curiosity, and engineering craft to build and verify reliable web products.",
  approachDetail:
    "Curious about technology since 2019 and now in my first year of professional IT experience. I work across PHP, WordPress, JavaScript, and TypeScript while building automated testing skills with Playwright and Cypress.",
  heroStack: ["PHP", "WordPress", "TypeScript", "Playwright", "Cypress"],
  email: "hello@emcore.top",
  github: "https://github.com/mkhantk",
  linkedin: "https://www.linkedin.com/in/minkhantkyaw102",
  resumeUrl: "#contact",
  testReportUrl: "https://mkhantk.github.io/emcore/",
};

export const EXPERIENCE: ExperienceItem[] = [
  {
    period: "Present · Year 1",
    role: "Developer & QA Engineer — TAM79",
    context: "Custom WordPress/PHP Engineering & Quality Assurance",
    summary:
      "Building and verifying custom-engineered production platforms — including the zero-plugin custom TAM79 corporate theme (tam79-myanmar.com), the Hot Deal group-buy & auction commerce engine, and Pogeunhanson.",
  },
  {
    period: "2025 · Hackathon",
    role: "Code2Career Hackathon — ChateSat",
    context: "Yangon, Myanmar · Frontend Developer",
    summary:
      "Built ChateSat with a team to solve volunteer coordination and information sharing during disaster relief using Next.js, TypeScript, Tailwind CSS, and shadcn/ui.",
  },
  {
    period: "2019 — Present",
    role: "Self-Taught Developer & Curious Learner",
    context: "Independent Path into IT",
    summary:
      "Broke into the IT industry independently through hands-on web development, hackathons, and continuous learning — continuously expanding across web development and test automation.",
  },
  {
    period: "Education",
    role: "B.A. in English",
    context: "Communication & Analytical Foundation",
    summary:
      "Brings structured writing, clear bug reporting, readable test documentation, and strong cross-team communication into every engineering workflow.",
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: "tam79-corporate",
    index: "01",
    title: "TAM79",
    category: "Development",
    tags: ["Custom WP Theme", "PHP", "JavaScript"],
    summary:
      "Custom-engineered corporate platform built from scratch as a zero-plugin WordPress theme with native English, Myanmar, and Korean support.",
    outcome: "0 Plugins · EN · MY · KO",
    liveUrl: "https://tam79-myanmar.com",
    isPrivateRepo: true,
  },
  {
    id: "hot-deal-commerce",
    index: "02",
    title: "Hot Deal",
    category: "Development",
    tags: ["Custom PHP", "REST API", "WooCommerce", "JavaScript"],
    summary:
      "Customized multi-mode commerce platform uniting group-buy deals, live auctions, reward points, and performance-tuned REST & AJAX workflows.",
    outcome: "-48% Load · 630ms",
    isPrivateRepo: true,
  },
  {
    id: "chatesat",
    index: "03",
    title: "ChateSat — Disaster Relief Platform",
    category: "Development",
    tags: ["Next.js", "TypeScript", "Tailwind", "shadcn/ui"],
    summary:
      "Volunteer coordination system built at Code2Career Hackathon 2025 so relief teams can communicate and collaborate after a disaster.",
    outcome: "Code2Career 2025",
    repoUrl: "https://github.com/happer64bit/chate-sat",
  },
  {
    id: "morning-site-integrity",
    index: "04",
    title: "Morning Check",
    category: "QA & Automation",
    tags: ["Playwright", "TypeScript", "GitHub Actions", "Telegram"],
    summary:
      "Automated daily Playwright site-integrity and health probe running on a scheduled GitHub Actions cron with a custom Telegram reporter alerting the team on live & staging status.",
    outcome: "Daily Cron · Telegram",
    isPrivateRepo: true,
  },
];

export const QA_PIPELINE: PipelineStage[] = [
  {
    id: "code",
    step: "01",
    label: "Code",
    command: "git push origin main",
    detail: "Modular TypeScript, PHP, and clean component architecture",
    status: "Committed",
  },
  {
    id: "typecheck",
    step: "02",
    label: "Typecheck",
    command: "tsc --noEmit && eslint .",
    detail: "Static analysis & strict TypeScript contract verification",
    status: "Passed",
  },
  {
    id: "tests",
    step: "03",
    label: "Playwright E2E",
    command: "npx playwright test",
    detail: "Desktop & mobile E2E, theme persistence & runtime integrity checks",
    status: "Verified",
  },
  {
    id: "deploy",
    step: "04",
    label: "Deploy",
    command: "next build → emcore.top",
    detail: "Production bundle shipped only after every check is green",
    status: "Live",
  },
];

export const CAPABILITY_GROUPS = [
  {
    title: "Development",
    items: ["TypeScript", "JavaScript", "PHP", "WordPress", "React", "Next.js", "Tailwind CSS"],
  },
  {
    title: "QA & Automation",
    items: ["Playwright", "Cypress", "E2E Architecture", "API Testing", "Page Object Model", "Accessibility Checks"],
  },
  {
    title: "Engineering & CI",
    items: ["GitHub Actions", "Linux", "Git", "CI/CD Pipelines", "Test Reporting", "Open Source"],
  },
];
