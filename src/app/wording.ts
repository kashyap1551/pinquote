// Every sentence a visitor sees. DRAFT until the owner approves it (CLAUDE.md, rule 9).

export const UI = {
  title: "Pinquote",
} as const;

export const HOME = {
  headline: "Pinquote turns customer calls into a roadmap you can defend, with the customer's own words behind every line.",
  demo: "Try the demo",
} as const;

// The numbers in these sentences are always given by code.
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const DEMO = {
  pageTitle: "Pinquote demo",
  heading: "What customers raised",
  note: (calls: number) => `Demo: ${calls} invented customer calls. An AI model found the issues; code checked every quote against its call and counted everything.`,
  filters: "Filters",
  plan: "Plan",
  country: "Country",
  clear: "Clear filters",
  counting: (shown: number, all: number) => `Counting ${shown} of ${plural(all, "call", "calls")}.`,
  empty: "No findings match these filters.",
  topThree: "Top three themes",
  download: "Download the brief",
  scoreLine: (blocker: number, major: number, minor: number) => `Score: different customers × average severity (blocker ${blocker}, major ${major}, minor ${minor}).`,
  allThemes: "All themes",
  noProblems: "No problems or requests in these calls.",
  praise: "Praise, counted apart",
  ungrouped: "In no theme",
  customers: (n: number) => plural(n, "customer", "customers"),
  findings: (n: number) => plural(n, "finding", "findings"),
  score: (score: string) => `Score ${score}`,
  mix: { blocker: "blocker", major: "major", minor: "minor", none: "not rated" },
  kinds: { pain: "Pain", request: "Request", churn_risk: "Churn risk", praise: "Praise" },
  severities: { blocker: "Blocker", major: "Major", minor: "Minor" },
  notRated: "Not rated",
  lines: (ids: readonly string[]) => `${ids.length === 1 ? "Line" : "Lines"} ${ids.join(", ")}`,
  showInCall: "Show in the call",
  callWith: (name: string) => `Call with ${name}`,
  close: "Close",
  quoted: "Quoted line:",
  brief: {
    file: "pinquote-brief.md",
    title: "Pinquote brief",
    filters: (parts: readonly string[]) => `Filters: ${parts.length === 0 ? "none" : parts.join("; ")}.`,
    topThree: "Top three themes",
  },
} as const;
