// Every sentence a visitor sees. DRAFT until the owner approves it (CLAUDE.md, rule 9).

export const UI = {
  title: "Pinquote",
} as const;

export const HOME = {
  headline: "Pinquote turns customer calls into a roadmap you can defend, with the customer's own words behind every line.",
  demo: "Try the demo",
} as const;

export const THEME = {
  label: "Theme",
  light: "Light",
  dark: "Dark",
  system: "System",
} as const;

// The numbers in these sentences are always given by code.
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const DEMO = {
  pageTitle: "Pinquote demo",
  heading: "What customers raised",
  note: (calls: number) => `Demo: ${calls} invented customer calls. An AI model found the issues; code checked every quote against its call and counted everything.`,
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
  // The look of PQ-06.
  nav: { label: "Main", menu: "Menu", themes: "Themes", quotes: "Quotes", brief: "Brief" },
  exactTitle: "Exact words only",
  exactText: "A quote that is not word for word in its call is never shown.",
  cameUp: (theme: string, customers: number, calls: number) => `${theme} came up in ${customers} of ${plural(calls, "call", "calls")}`,
  topTheme: "Top theme",
  moreThemes: "More themes",
  callCount: (n: number) => plural(n, "call", "calls"),
  callsNote: "Read in full, line by line",
  quoteCount: (n: number) => plural(n, "quote", "quotes"),
  allVerified: "All verified",
  quotesNote: "Matched to their exact lines",
  worthALook: "Worth a look",
  allPlans: "All plans",
  allCountries: "All countries",
  counted: (plans: readonly string[], countries: readonly string[]) => `${plans.join(", ") || "All plans"}, ${countries.join(", ") || "all countries"}`,
  saidAbout: (theme: string) => `What they said about ${theme}`,
  allOf: (n: number) => `All ${n}`,
  verified: "Verified",
  whoRaised: (theme: string) => `Who raised ${theme}`,
  planName: (plan: string) => `${plan} plan`,
  preview: "Brief preview",
  markdown: "Markdown",
  // "5 of 12 customers" (approved in PQ-06), in two parts: the home page's card sets the numbers large and the word under them.
  ofAll: (customers: number, calls: number) => `${customers} of ${calls}`,
  customersWord: (calls: number) => (calls === 1 ? "customer" : "customers"),
  brief: {
    file: "pinquote-brief.md",
    title: "Pinquote brief",
    filters: (parts: readonly string[]) => `Filters: ${parts.length === 0 ? "none" : parts.join("; ")}.`,
    topThree: "Top three themes",
  },
} as const;
