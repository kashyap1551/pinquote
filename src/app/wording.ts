// Every sentence a visitor sees. DRAFT until the owner approves it (CLAUDE.md, rule 9).
import { TRY_CONVERSATIONS } from "../lib/business/limits";
import { MAX_AUDIO_FILE_BYTES, MAX_AUDIO_MINUTES, MAX_CALLS, MAX_LINES, MAX_QUESTION } from "../lib/live/limits";
import { MAX_CHARACTERS, MIN_TURNS } from "../lib/transcript/gate";

export const UI = {
  title: "Pinquote",
} as const;

export const HOME = {
  // PQ-65. DRAFT: the new offer, for the owner or team lead of a small company.
  headline: "See what is costing you customers, in their own words.",
  forWhom: "For small companies that can't listen to every call",
  offer: "Pinquote reads your sales and customer service conversations. It shows the problems that keep coming up, where each fix belongs, and what to say next time.",
  example: "See the example report",
  exampleNote: "The example needs no code. Your own conversations need an access code. Ask for one at contact@chinmaykashyap.com.",
  exampleCard: "Example, an invented company",
  count: (conversations: number) => plural(conversations, "conversation", "conversations"),
  numbers: { conversations: "invented conversations in the example", quotes: "quotes in its report, each found in its conversation by code", problems: "main problems first, so that you know where to start" },
  getTitle: "What you get",
  get: [
    { title: "A business report", text: "The few problems that cost the most. Each shows how many customers raised it, how many you lost, and their exact words." },
    { title: "An answer guide", text: "For each hard question: what customers asked, what your team said, and a clear, true answer." },
    { title: "A follow-up", text: "Mark a problem as fixed on a date. Later conversations show whether customers still raise it." },
  ],
  wallTitle: "Their words, not a summary",
  wallText: "In the report, every quote opens the conversation it comes from. A quote that code can't find there is never shown.",
  steps: [
    "Describe your business once. Then add conversations as text or recordings, and say which sales calls you won or lost.",
    "An AI model reads one conversation at a time. Code checks every quote and does all the counting.",
    "Read the report, mark what is wrong, and download it. Your team's names are hidden, and nobody is scored.",
  ],
  managersTitle: "For product managers",
  managersNote: "The first version is still here.",
  managers: "Pinquote turns customer calls into a roadmap you can defend, with the customer's own words behind every line.",
  demo: "Try the demo",
  // PQ-53. Approved by the reviewer (an AI), at the owner's request, 17 December 2026. Under "Try the demo" and at the top of the page that adds calls.
  // UX-1 (PQ-57). Approved by the reviewer (an AI), at the owner's request, 17 December 2026. The note under the hero buttons and at the top of the page that adds calls.
  codeNote: "The demo needs no code. Finding themes in your own calls needs an access code. Ask for one at contact@chinmaykashyap.com.",
  // PQ-15: the top bar's two links.
  how: "How it works",
  github: "GitHub",
  // PQ-50: what a screen reader calls the top menu. DRAFT.
  menu: "Site",
} as const;

// The footer of every page (PQ-50). Approved by the reviewer (an AI), at the owner's request, 16 December 2026.
export const FOOTER = {
  by: "Built by Chinmay Kashyap",
  caseStudy: "Read the case study",
  // PQ-53. Approved by the reviewer (an AI), at the owner's request, 17 December 2026.
  early: "Still being built: this is an early version, and more features are on the way.",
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
  onlyLoose: (n: number) => (n === 1 ? "1 problem or request was found, but it is in no theme." : `${n} problems and requests were found, but none is in a theme.`),
  noneHeld: "No finding passed the quote check.",
  praise: "Praise, counted apart",
  ungrouped: "In no theme",
  customers: (n: number) => plural(n, "customer", "customers"),
  findings: (n: number) => plural(n, "finding", "findings"),
  score: (score: string) => `Score ${score}`,
  mix: { blocker: "blocker", blockers: "blockers", major: "major", minor: "minor", none: "not rated" },
  kinds: { pain: "Pain", request: "Request", churn_risk: "Churn risk", praise: "Praise" },
  severities: { blocker: "Blocker", major: "Major", minor: "Minor" },
  notRated: "Not rated",
  lines: (ids: readonly string[]) => `${ids.length === 1 ? "Line" : "Lines"} ${ids.join(", ")}`,
  showInCall: "Show in the call",
  // Between the parts of a quote that was joined from two or more places (PQ-50). DRAFT.
  laterInCall: "and later in the same call:",
  // A quote a spec draft has already shown in full above is folded here (PQ-41, issue 8 of the walk); one press opens it.
  sameAbove: "Same quote as above",
  callWith: (name: string) => `Call with ${name}`,
  close: "Close",
  quoted: "Quoted line:",
  // The look of PQ-06.
  nav: { label: "Main", menu: "Menu", themes: "Themes", quotes: "Quotes", brief: "Brief", revenue: "Revenue", spec: "Spec", add: "Add calls", privacy: "Privacy", example: "Example report", report: "Your report" },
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
  // PQ-15: a theme opens beside the list.
  seeAll: (n: number) => (n === 1 ? "See 1 finding" : `See all ${n} findings`),
  backToThemes: "Back to the themes",
  verified: "Verified",
  whoRaised: (theme: string) => `Who raised ${theme}`,
  // Live calls may come with no plan.
  planName: (plan: string) => (plan ? `${plan} plan` : "Plan not given"),
  otherPlans: "Other plans",
  preview: "Brief preview",
  markdown: "Markdown",
  markdownNote: "The download is a plain text file that ends in .md. Any text editor opens it.",
  // "5 of 12 customers" (approved in PQ-06), in two parts: the home page's card sets the numbers large and the word under them.
  brief: {
    file: "pinquote-brief.md",
    title: "Pinquote brief",
    filters: (parts: readonly string[]) => `Filters: ${parts.length === 0 ? "none" : parts.join("; ")}.`,
    topThree: "Top three themes",
  },
} as const;

// Revenue at stake and RICE (PQ-27). DRAFT.
export const REVENUE = {
  heading: "Revenue at stake",
  how: "Each theme adds up the yearly value of the customers who raised it, each customer once. A customer in two themes counts in both, so do not add the themes together.",
  perYear: (total: string) => `${total} a year`,
  noValue: (names: readonly string[]) => `No value in the table for: ${names.join(", ")}.`,
  reach: (customers: number) => `Reach ${customers}`,
  impact: (weight: string) => `Impact ${weight}`,
  confidence: (findings: number) => `Confidence ${findings}`,
  effort: "Effort",
  // PQ-40: said once, above the list, where a first-time reader looks, and not only in the small print under it.
  effortHint: "Type an effort number for each theme, in days, weeks or points, the same unit for every theme, and its RICE score appears beside it.",
  effortFor: (theme: string) => `Effort for ${theme}`,
  score: (score: string) => `RICE ${score}`,
  riceLine: (blocker: number, major: number, minor: number) =>
    `RICE = Reach × Impact × Confidence ÷ Effort. Reach: different customers. Impact: average severity (blocker ${blocker}, major ${major}, minor ${minor}). Confidence: findings with a checked quote. Effort: your number, in the same unit for every theme.`,
  tableTitle: "Your customer table",
  demoNote: "These yearly values are invented for the demo. Change them to see the figures move.",
  liveNote: "Type or paste what each customer pays you in a year. It stays in this browser and is never sent anywhere.",
  label: "One customer on each line: name, plan, yearly value",
  columns: "Customer, Plan, Yearly value",
  matched: (valued: number, all: number) => `${valued} of ${plural(all, "customer", "customers")} in these calls ${valued === 1 ? "has" : "have"} a value.`,
  problems: {
    no_name: (line: number) => `Line ${line} was not read: it has no customer name.`,
    bad_value: (line: number) => `Line ${line} was not read: the yearly value is not a number such as 1200 or 1,200.50.`,
    repeated: (line: number) => `Line ${line} was not read: this customer is already in the table.`,
  },
  unmatched: (names: readonly string[]) => `No call has this name: ${names.join(", ")}.`,
  reset: "Reset the table",
  confirmReset: "Put the table and the effort numbers back as they were?",
  notSaved: "This browser would not save your table. It stays only until you leave this page.",
  unreadable: "The table kept in this browser could not be read. Reset it to start again.",
} as const;

// The spec drafter (PQ-27). DRAFT until the owner approves it.
export const SPEC = {
  heading: "Spec draft",
  draft: "Draft",
  check: "This is a draft. Check every claim against the quotes under it before you use it.",
  demoNote: "The demo has drafts, written by hand, for three themes. No AI is called here.",
  byHand: "Written by hand for the demo. No AI made it.",
  byAi: "An AI model wrote this draft from your checked quotes. Code left out every claim that cites none of them.",
  liveNote: "The AI is given the theme's name and its checked quotes, not who said them, or their plan or country. They go to Anthropic, which may keep them for up to 30 days, and longer in some cases.",
  choose: "Theme",
  noDraft: "no draft in the demo",
  notPrepared: "The demo has no draft for this theme. With your own calls you can draft any theme.",
  button: "Draft the spec",
  again: "Draft it again",
  running: "Drafting the spec. This can take up to a minute.",
  title: (theme: string) => `Draft spec: ${theme}`,
  sections: { problem: "Problem", who: "Who asked", stories: "User stories", metric: "Success metric", risks: "Risks", questions: "Open questions" },
  asked: (customers: number) => `${plural(customers, "customer", "customers")} raised this, counted by code.`,
  nothing: "No checked quote supports a claim here.",
  dropped: (n: number) => (n === 1 ? "1 claim was left out: it did not hold up against the quotes." : `${n} claims were left out: they did not hold up against the quotes.`),
  download: "Download the brief with this draft",
  file: "pinquote-brief-and-spec.md",
} as const;

// "Ask your customers" (PQ-10).
export const ASK = {
  heading: "Ask your customers",
  demoNote: "Three example questions with answers written for this demo. No AI is called here. Every sentence of an answer stands on quotes from the calls.",
  note: "Answers use only your checked quotes. The AI is not told who said them, or their plan or country. Your question and the quotes go through OpenRouter with zero data retention.",
  // PQ-40: the prepared answers do not follow the filter, and now say so.
  allCalls: (shown: number, all: number) => `These answers were written from all ${plural(all, "call", "calls")}, not only the ${plural(shown, "call", "calls")} you filtered to.`,
  question: "Your question",
  followUp: "One follow-up question",
  send: "Ask",
  again: "Ask a new question",
  running: "Looking through the quotes.",
  none: "Not in your calls.",
  dropped: (n: number) => (n === 1 ? "1 sentence was left out: it did not hold up against the quotes." : `${n} sentences were left out: they did not hold up against the quotes.`),
} as const;

const reasons = { quote: "Wrong quote", theme: "Wrong theme", severity: "Wrong severity", not_real: "Not a real issue", claim: "Wrong claim" } as const;

// "This is wrong" (PQ-10).
export const FEEDBACK = {
  button: "This is wrong",
  title: "What is wrong with this finding?",
  reasons,
  note: "Note (optional)",
  save: "Keep this mark",
  cancel: "Cancel",
  remove: "Remove the mark",
  stays: "Kept in this browser only. It is never sent anywhere.",
  marked: (reason: keyof typeof reasons) => `Marked: ${reasons[reason].toLowerCase()}`,
  markedShort: "Marked wrong",
  heading: "Your feedback",
  kept: (n: number) => (n === 0 ? "No finding is marked wrong." : `${plural(n, "finding", "findings")} marked wrong, kept in this browser only.`),
  export: "Export the feedback",
  file: "pinquote-feedback.json",
  deleteAll: "Delete the feedback",
  confirmDelete: "Delete every mark you made on these findings?",
  notDeleted: "This browser would not delete the feedback. Clear this site's data in your browser's settings.",
  notSaved: "This browser would not save the mark. It stays only until you leave this page.",
  unreadable: "The feedback kept in this browser could not be read. Delete it to mark findings again.",
  // A claim of a draft spec (PQ-27).
  claimButton: "This claim is wrong",
  claimTitle: "What is wrong with this claim?",
  claimsKept: (n: number) => `${plural(n, "claim", "claims")} of a draft spec marked wrong, kept in this browser only.`,
} as const;

const characters = MAX_CHARACTERS.toLocaleString("en-US");
const lines = MAX_LINES.toLocaleString("en-US");

// Live mode (PQ-09).
export const LIVE = {
  pageTitle: "Pinquote: add calls",
  label: "Your calls",
  heading: "Add your calls",
  intro: `Up to ${MAX_CALLS} calls, each up to ${characters} characters, one customer for each call. Nothing is sent until you say so.`,
  backToResults: "Back to your results",
  call: (n: number) => `Call ${n}`,
  // PQ-56. DRAFT. What the "Still needed" line says of a call the gate refused for being too short, in place of the general line.
  tooShort: (n: number) => `Call ${n} is too short: at least ${MIN_TURNS} turns.`,
  // PQ-56. DRAFT. Beside "Delete everything" over kept results: opens an empty form; the kept results stay until a new run succeeds.
  startNew: "Start new calls",
  name: "Customer name",
  nameTaken: "Another call has this name. Use one call for each customer.",
  plan: "Plan (optional)",
  country: "Country (optional)",
  transcript: "Transcript",
  transcriptHint: "One turn on each line, such as “Sam: The export keeps failing.” WebVTT and SRT text work too.",
  speaker: "Which speaker is the customer?",
  speakerNote: "Only the customer's words become findings.",
  remove: (n: number) => `Remove call ${n}`,
  add: "Add another call",
  upload: "Upload .txt files",
  leftOut: (files: number) => `${plural(files, "file was", "files were")} left out: at most ${MAX_CALLS} calls.`,
  unreadable: "A file could not be read.",
  tooManyLines: `This call has over ${lines} lines. Shorten it, for example by leaving out the small talk.`,
  preview: "What will be sent",
  previewNote: "Only these numbered lines are sent. The customer names, plans and countries you typed stay in this browser. Names and other details inside the lines are sent as written. Code can miss a number or an address, so read the lines before you send them.",
  removed: (emails: number, phones: number) => `Removed: ${plural(emails, "email address", "email addresses")} and ${plural(phones, "phone number", "phone numbers")}.`,
  consent: "I am allowed to share these calls. I agree that the lines above go to this site's server and, through OpenRouter, to an AI model with zero data retention. The server keeps nothing. If I later press “Draft the spec”, that theme's checked quotes go to Anthropic, which may keep them for up to 30 days, and longer in some cases.",
  privacyLink: "How your calls are handled (opens in a new tab)",
  code: "Access code",
  // Under every access code field, and nowhere else is the way to get a code said (UX-1, PQ-57). Approved by the reviewer (an AI), at the owner's request, 17 December 2026.
  codeHelp: "Needs an access code. Ask for one at contact@chinmaykashyap.com.",
  send: "Find the themes",
  // PQ-40: what the button waits for, while it is greyed out.
  stillNeeded: "Still needed before you can send:",
  needs: { calls: "a customer name and a transcript for each call", tick: "the tick in the box above", code: "the access code" },
  running: "Reading your calls. This can take a few minutes. Keep this page open.",
  unreachable: "The server could not be reached or did not answer properly. Your calls are still here. Try again.",
  notSaved: "This browser would not save the results. They stay only until you leave this page.",
  broken: "The results saved in this browser could not be read.",
  notDeleted: "This browser would not delete the saved results. Clear this site's data in your browser's settings.",
  deleteAll: "Delete everything",
  confirmDelete: "Delete your calls, results and feedback from this browser?",
  note: (calls: number, dropped: number) =>
    `Your calls: ${plural(calls, "call", "calls")}. An AI model found the issues; code checked every quote against its call and counted everything.` +
    (dropped > 0 ? ` ${plural(dropped, "finding was", "findings were")} left out: the quote was not found in the customer's words.` : ""),
  errors: {
    off: "Live mode is switched off.",
    not_set_up: "Live mode is not set up on this server.",
    access_code: "The access code is missing or wrong.",
    limits: `These calls are outside the limits: at most ${MAX_CALLS} calls, each up to ${characters} characters and ${lines} lines.`,
    gate: "One of these calls cannot be read.",
    conversation: "This conversation cannot be read by the server. Check its file, its length and who is on your side.",
    daily_cap: "Today's limit is used up. Try again tomorrow.",
    // PQ-64, for a visitor without an access code. DRAFT.
    try_used: `You have used today's ${TRY_CONVERSATIONS} tries without an access code. Go on tomorrow, or ask for a code.`,
    try_full: "Today's places without an access code are taken. Try again tomorrow, or ask for a code.",
    question: `This question is outside the limits: up to ${MAX_QUESTION} characters, with at most one follow-up.`,
    failed: "The AI service did not finish. Your calls are still here. Try again.",
    spec: "This theme is too large to draft.",
    consent: "Tick the box to say you have permission to upload this recording.",
    audio: "The server could not read this recording.",
  },
} as const;

const megabytes = MAX_AUDIO_FILE_BYTES / 1024 / 1024;

// A call recording (PQ-29). DRAFT until the owner approves it.
export const RECORDING = {
  open: "Upload a call recording",
  limits: `mp3, m4a, wav, webm, mp4 or mov, at most ${megabytes} MB and ${MAX_AUDIO_MINUTES} minutes. Of a video only the sound is used. A long recording needs a lot of memory, so use a computer for it. Choosing a file sends nothing.`,
  where: "When you press “Transcribe this recording”, the sound goes to this site's server and, through OpenRouter, to Mistral's model Voxtral Small, which writes it down and marks who spoke, with zero data retention. This site does not save the recording.",
  unredacted: "Names, emails and phone numbers said aloud cannot be taken out of the sound.",
  consent: "I have permission to upload this recording",
  code: "Access code for the recording",
  file: "Recording file",
  send: "Transcribe this recording",
  reading: "Reading the file in your browser.",
  progress: (part: number, parts: number) => `Transcribing part ${part} of ${parts}. Keep this page open.`,
  marking: "Marking who spoke.",
  wrongType: "Choose an mp3, m4a, wav, webm, mp4 or mov file.",
  tooBig: `This file is over ${megabytes} MB.`,
  tooLong: `This recording is over ${MAX_AUDIO_MINUTES} minutes. Cut it into shorter parts.`,
  unreadable: "This browser could not read the sound in this file. Save only the sound as an mp3 or m4a file, or try another browser, and add it again.",
  goesOn: "The parts that were transcribed are kept: press the button again to go on from there.",
  silent: "No speech was found in this recording.",
  full: `There are already ${MAX_CALLS} calls. Remove one to add this transcript.`,
  added: (call: number) => `The transcript is in call ${call}. Add the customer's name, then read the lines before you send them.`,
  heading: "Check the speakers",
  check: "An AI model guessed who said each sentence. Fix any that are wrong. Only the customer's words become findings.",
  kept: "The recording has not been saved. Only this text is left, on this page.",
  swap: "Swap the two speakers",
  who: (sentence: number) => `Speaker of sentence ${sentence}`,
  roles: { interviewer: "Interviewer", customer: "Customer" },
  use: "Use this transcript",
  discard: "Throw this transcript away",
} as const;

// The sample recording (PQ-31): the two screens above, shown with a recording made earlier. Approved by the reviewer, 2026-12-14.
export const SAMPLE = {
  open: "See a sample recording",
  label: "This is a demo. The call is invented, and computer voices read it.",
  earlier: "The transcript was made earlier: it is the script the voices read. No AI model heard this recording, and nothing is sent now.",
  player: "Sample recording",
  check: "In a real upload, an AI model guesses who said each sentence, and you fix any that are wrong. Only the customer's words become findings.",
  added: "This is the invented sample, not one of your calls. Clear it before you send your own.",
} as const;

/** The title of the privacy page's part on the report. */
const REPORT_PART = "If you make a report on your business";

export const PRIVACY = {
  reportPageTitle: "Privacy of your report",
  wholePage: "Read the whole privacy page",
  pageTitle: "Pinquote: privacy",
  heading: "Privacy",
  // The short version at the head of the page (PQ-41, issue 7 of the walk): each line restates a section below, and says no more than it does. DRAFT.
  inShortTitle: "In short",
  inShortNote: "The sections below give the details, and the providers' own words.",
  // The report is what most readers come for, and its part stands low on the page (PQ-81).
  reportPart: REPORT_PART,
  reportWay: "Making a report on your business? Read that part",
  inShort: [
    "Your calls, results and notes are kept in this browser. The site has no accounts and no database.",
    "Before a call’s lines are sent, your browser removes email addresses and phone numbers. It can miss some, and names and other details are sent as written. A recording’s sound is sent as it is.",
    "Lines go through OpenRouter to an AI model when you find themes or ask a question, and a theme’s name and quotes go to Anthropic when you draft a spec. Anthropic may keep what the spec step sends for up to 30 days, and longer in some cases.",
    "The site’s server saves no call, result or name. “Delete everything” clears them from this browser, but it cannot delete what Anthropic has.",
    "The demo uses invented calls and sends nothing.",
    "If you make a report on your business, your description and your conversations go to Anthropic, which may keep them for up to 30 days, and longer in some cases.",
  ],
  sections: [
    {
      title: "Your calls stay in this browser",
      text: [
        "What you paste or upload, the customer names, plans and countries you type, and your results are held in this browser, on this device. The site has no accounts and no database.",
        "The access code is not saved. Your choice of light or dark is remembered in this browser.",
        "What you mark with “This is wrong”, and your notes, are kept in this browser and are never sent anywhere.",
        "A revenue table and effort numbers you type are kept in this browser and are never sent anywhere. “Delete everything” removes them too.",
      ],
    },
    {
      title: "Emails and phone numbers are removed first",
      text: [
        "Before a call’s lines are sent, code in your browser removes email addresses and phone numbers, and shows you exactly what will be sent. It looks for the usual written forms and can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names and other details are sent as written. Read the lines before you send them, and remove what you do not want to share.",
        // PQ-81.
        "To keep a line back, press “Leave out” beside it under “Look and correct”, or remove that conversation.",
        "A recording is different: its sound is sent as it is, before any of this can happen.",
      ],
    },
    {
      title: "If you upload a recording",
      text: [
        "You tick a box to say you have permission to upload it, and enter the access code. Your browser turns the file into pieces of about two minutes and sends them one at a time to this site's server. Nothing takes out a name, an email address or a phone number that is said aloud.",
        "The server sends each piece through OpenRouter to Mistral's model Voxtral Small, which writes the words down and marks who spoke in one request. Every such request asks for a provider with zero data retention that does not collect your data.",
        "A second way is kept as a fallback and is not in use: Groq writes the words down, and Claude Haiku 5.5, at Anthropic, marks who spoke. It is not zero data retention. If the site's owner switches to it, this page will be changed first.",
        "The recording is deleted right after transcription: this site holds each piece in memory for that one request and saves it nowhere. Your browser keeps only the text.",
      ],
    },
    {
      title: "What OpenRouter and the companies behind it keep",
      text: [
        "OpenRouter's page on zero data retention says: “For inference content covered by OpenRouter’s ZDR policy, we do not retain prompts or responses after processing, except when you explicitly choose to have us store them or when retention is needed for CSAM review, reporting, and related legal preservation.”",
        "Its page on choosing providers says that a request asking for zero data retention can still reach some that keep data: “Safety Retention endpoints (which may retain prompts and responses from any request, only to prevent abuse, and don't train on them) are also eligible unless your privacy settings or guardrail are set to ZDR only.”",
        "Checked on 13 December 2026: the OpenRouter account this site uses is set to “ZDR only” for “All other models”, the group that covers both models this site asks OpenRouter for, so Safety Retention endpoints are not used for them. Neither is run by OpenAI: gpt-oss-120b was published by OpenAI, and other companies run it. The account also requires zero-data-retention endpoints for Anthropic models asked for through OpenRouter. This site asks for none that way: its requests to Claude go straight to Anthropic, and that setting does not reach them.",
      ],
      links: { openrouter: "OpenRouter's page on zero data retention", routing: "OpenRouter's page on choosing providers" },
    },
    {
      title: "What is sent, and to whom",
      text: [
        "When you press “Find the themes”, those lines go to this site's server, which sends them through OpenRouter to an AI model, gpt-oss-120b.",
        "Each step is one request: one for each call, and one that groups what was found. A step may be sent again if the connection failed or took too long, if the service was busy or had an error, or if its answer could not be used.",
        "When you ask a question about your results, the question and your checked quotes are sent the same way, after emails and phone numbers are removed.",
        "When you press “Draft the spec”, this site's server sends the theme's name and its checked quotes to Anthropic, to an AI model, Claude Haiku 5.5, after emails and phone numbers are removed. This step does not go through OpenRouter.",
        "The site's owner can switch the spec step back to OpenRouter. It is then sent like the others.",
        "Every request to OpenRouter asks it to use only providers with zero data retention that do not collect your data.",
      ],
    },
    {
      title: "What Groq would keep, if the fallback were used",
      text: [
        "Groq's page on your data says: “By default, Groq does not retain customer data for inference requests.” It also says: “We may temporarily log inputs and outputs only when:” and names two cases, “Troubleshooting errors that degrade platform reliability, or” and “Investigating suspected abuse (e.g. rate-limit circumvention).”",
        "“These logs are retained for up to 30 days, unless legally required to retain longer.” Count on that. The page was read on 13 December 2026.",
      ],
      links: { groq: "Groq's page on your data" },
    },
    {
      title: "What Anthropic keeps when you draft a spec",
      text: [
        "There is no zero data retention for the spec step. Anthropic may keep what is sent for up to 30 days, and longer in some cases.",
        "Anthropic's API documentation says: “Conversation content (your prompts and Claude’s outputs) is not retained by default; the exception is Covered Models, which require 30-day retention.” Claude Haiku 5.5 is not on its list of Covered Models.",
        "Anthropic's privacy centre says: “For Anthropic API users, we automatically delete inputs and outputs on our backend within 30 days of receipt or generation, except:”. The exceptions it lists include “If we need to retain them for longer to enforce our Usage Policy (UP)” and “In compliance with the law”.",
        "The two pages do not say the same thing, so count on the longer time.",
        "The documentation also says: “if a chat or session is flagged, Anthropic may retain inputs and outputs for up to 2 years.” And: “Retained data is never used for model training without your express permission.”",
        "Both pages were read on 13 December 2026. “Delete everything” clears this browser. It cannot delete what Anthropic has.",
      ],
      links: { documentation: "Anthropic's API documentation on data retention", centre: "Anthropic's privacy centre on how long it keeps data" },
    },
    {
      title: REPORT_PART,
      text: [
        "When you start the reading, your browser sends one conversation at a time to this site's server: its lines, whether it is a sales call or customer service, and whether the sale was won or lost. Your description of the business goes with it, without the lines that list your team. The server sends this to Anthropic, to an AI model, Claude Haiku 5.5. A last request sends one-sentence summaries of what was found.",
        "The names of your team, the customer's name, the date and the file's name stay in this browser. Names inside the conversations are sent as written.",
        "If you add a recording, its sound goes through OpenRouter to Mistral first, as with any recording here. The reading itself does not go through OpenRouter and has no zero data retention: what is sent may be kept there for up to 30 days, and longer in some cases.",
        "What you mark as fixed or wrong stays in this browser and in the file you download. “Delete everything” under your report removes your description, conversations, report and marks. The results of “Add calls” have a button of their own.",
        "“Save a copy” makes a file on your own device with all of it, names included. It is sent nowhere. “Delete everything” can’t delete that file: delete it yourself.",
      ],
    },
    {
      title: "The server keeps nothing",
      text: [
        "No call, result or name is saved or written to the server's logs. The logs hold only technical figures: the step, the model, the version of its instructions, token counts, the number of requests, the time taken, the cost and whether it worked.",
        "The company that hosts the site keeps its usual technical records of a visit, such as its time and your network address.",
      ],
    },
    {
      title: "How to delete everything",
      text: [
        "Press “Delete everything” on your results. This removes your calls, results and feedback from this browser. Clearing this site's data in your browser does the same.",
        "The demo uses invented calls and sends nothing.",
      ],
    },
  ],
} as const;

/**
 * PQ-49: the words that replace some of the above when the spec step goes through OpenRouter to zero-data-retention endpoints (the setting
 * SPEC_ZDR on), and only then (zdrWords.ts picks). With it off, the words above are what the site says. DRAFT until the reviewer approves them.
 * The quotes in `whoRuns` are word for word from the pages named in its links, read on 16 December 2026 (docs/day0/PQ-49-VENDOR-PAGES.md).
 */
export const ZDR = {
  specNote: "The AI is given the theme's name and its checked quotes, not who said them, or their plan or country. They go through OpenRouter, which is asked to use only endpoints it lists as having zero data retention.",
  consent: "I am allowed to share these calls. I agree that the lines above go to this site's server and, through OpenRouter, to an AI model with zero data retention. The server keeps nothing. If I later press “Draft the spec”, that theme's checked quotes go through OpenRouter too, to an endpoint it lists as having zero data retention.",
  inShort: [
    "Lines go through OpenRouter to an AI model when you find themes, ask a question or draft a spec. OpenRouter is asked to use only endpoints that it lists as having zero data retention.",
    "The site’s server saves no call, result or name. “Delete everything” clears them from this browser, but it cannot delete what a provider keeps.",
  ],
  openRouterChecked:
    "Checked on 13 December 2026: the OpenRouter account this site uses is set to “ZDR only” for “All other models”, the group that covers the two models the other steps ask for, so Safety Retention endpoints are not used for them. Neither is run by OpenAI: gpt-oss-120b was published by OpenAI, and other companies run it. The account also requires zero-data-retention endpoints for Anthropic models asked for through OpenRouter, which is how the spec step asks for Claude Haiku 5.5.",
  sentSpec:
    "When you press “Draft the spec”, this site's server sends the theme's name and its checked quotes through OpenRouter to an AI model, Claude Haiku 5.5, after emails and phone numbers are removed. Every such request asks for endpoints with zero data retention only. OpenRouter lists two for this model, run by Google and by Amazon, and Anthropic's own endpoint is not used. If neither answers, the draft fails and nothing is sent anywhere else.",
  whoRuns: {
    title: "Who runs the model that drafts the spec",
    text: [
      "The spec step asks OpenRouter for Claude Haiku 5.5, and only for endpoints on its list of zero-data-retention endpoints. That list, read on 16 December 2026, names two for this model: Google (Vertex AI) and Amazon Bedrock. It marks neither as keeping prompts and responses for safety. Anthropic's own endpoint is not on the list and is not asked. The list changes, and this page says what it said that day.",
      "Google's page on data governance says: “By default, Google-managed Claude Opus, Claude Sonnet, and Claude Haiku models without Anthropic's Cyber Verification Program (CVP) enabled aren't subject to 30-day abuse-monitoring logging, and they require no ZDR enrollment.” It also says that for “Claude Fable models, Claude Mythos models, and any Claude model with CVP enabled”, “This data is retained for up to 30 days to conduct safety and abuse monitoring.”",
      "Google's page on abuse monitoring names “Haiku >=5.5 when advancedAiEnabled” among the models that count, when that setting is on for the Cyber Verification Program. The site's owner cannot see whether it is on for this endpoint. The data governance page also says: “Google doesn't define ZDR for these models.” And: “Google won't use your data to train or fine-tune any AI/ML models without your prior permission or instruction.”",
      "Amazon's page on data retention for Bedrock says: “Amazon Bedrock doesn't share your content with model providers under any mode.” With its setting “none”, Amazon Bedrock “doesn't write your inputs or outputs to durable storage”. With its setting “default”: “AWS may retain your inputs and outputs for abuse detection. The model provider doesn't receive them.” Its FAQ says: “With Amazon Bedrock, your content is not used to improve the base models and is not shared with any model providers.”",
      "The same page says: “Claude models released before Claude Fable 5 don't require data retention.” It does not name Claude Haiku 5.5, and nothing on it says which setting OpenRouter uses with Amazon. So neither company's pages settle zero retention for this model; the only statement that it has none is OpenRouter's list. Count on the chance that one of them keeps what is sent for a short time to look for abuse.",
      "The pages were read on 16 December 2026. “Delete everything” clears this browser. It cannot delete what a provider keeps.",
    ],
    links: {
      zdrList: "OpenRouter's list of zero-data-retention endpoints",
      googleGovernance: "Google's page on data governance",
      googleAbuse: "Google's page on abuse monitoring",
      awsRetention: "Amazon's page on data retention in Bedrock",
      awsFaq: "Amazon Bedrock's FAQ",
    },
  },
} as const;

// The pages for what is not there and what broke (PQ-11).
export const PROBLEM = {
  notFoundTitle: "Pinquote: page not found",
  notFound: "Page not found",
  notFoundText: "There is no page at this address.",
  broken: "Something went wrong",
  brokenText: "This page could not be shown. Try again, or start from the home page.",
  retry: "Try again",
  home: "Go to the home page",
  demo: "Open the demo",
} as const;

// The business report (PQ-60). DRAFT until the owner approves it.

/** Where a fix belongs, in the words of the report. */
const fixes = {
  offer: "Change what we sell or how it works",
  promise: "Promise only what we can keep",
  missing_answer: "Agree on one answer and write it down",
  conversation: "Listen, don’t push, and follow up",
} as const;

export const REPORT = {
  pageTitle: "Pinquote: example report",
  heading: "What is costing you customers",
  exampleHeading: "What is costing Rotaplum its customers",
  exampleNote: (conversations: number) => `Rotaplum is an invented company, and its ${conversations} conversations are invented too. The result is a real one: an AI model read them, and code checked every quote and counted everything.`,
  ownNote: (conversations: number) => `From ${plural(conversations, "conversation", "conversations")}. An AI model read them. Code checked every quote and counted everything.`,
  leftOut: (moments: number) => (moments === 1 ? "1 quote was left out: code could not confirm it." : `${moments} quotes were left out: code could not confirm them.`),
  notRead: (conversations: number) => (conversations === 1 ? "1 conversation could not be read and is not in this report." : `${conversations} conversations could not be read and are not in this report.`),
  // PQ-72.
  partNotRead: (conversations: number) => (conversations === 1 ? "The newest messages of 1 conversation could not be read and are not in this report." : `The newest messages of ${conversations} conversations could not be read and are not in this report.`),
  views: "Parts of the report",
  report: "Problems",
  // The sentence at the top.
  first: (title: string, customers: string) => `The most important thing: ${title}. It came up with ${customers}.`,
  // PQ-94: how many more are as big is said, so that the one named does not stand there as the only one.
  tied: (title: string, customers: string, more: number) => `Among the biggest things: ${title}. It came up with ${customers}. ${more === 1 ? "1 more is just as big." : `${more} more are just as big.`}`,
  noneTitle: "Nothing here costs you customers again and again.",
  none: (conversations: number) => `In ${plural(conversations, "conversation", "conversations")}, no problem came up with two or more customers.`,
  onePersonTitle: "Things did come up again. They are in the last line below.",
  onePersonOnly: (conversations: number) => `In ${plural(conversations, "conversation", "conversations")}, what came up again was seen only, or almost only, with one of your people, so it is not shown as a problem of the business. To read it, open the last line below.`,
  // PQ-69: in a small company one person may do it all.
  withOne: {
    sales: "One person had all the sales calls here. So we can't tell if a problem comes from them or from your business. Add a colleague's sales calls, if you can.",
    service: "One person did all the customer service here. So we can't tell if a problem comes from them or from your business. Add a colleague's conversations, if you can.",
  },
  customers: (customers: number, lost: number) => `${plural(customers, "customer", "customers")}${lost === 0 ? "" : customers === 1 ? ", lost" : lost === customers ? ", all of them lost" : `, ${lost} of them lost`}`,
  fixes,
  // PQ-94, DRAFT. On a problem, so that the label does not read as sure advice.
  toTry: (fix: string) => `To try: ${fix}`,
  salesCalls: (lost: number, won: number) => `Came up in ${plural(lost, "lost sales call", "lost sales calls")} and ${plural(won, "won sales call", "won sales calls")}.`,
  tooFew: "Too few calls to say anything about won and lost.",
  // PQ-66: what came together, never "because".
  answered: (clear: { won: number; lost: number }, unclear: { won: number; lost: number }) => `With a clear, true answer: ${clear.won} won, ${clear.lost} lost. Without one: ${unclear.won} won, ${unclear.lost} lost.`,
  // PQ-94, DRAFT. Said after the two counts: the calls can be more than the customers named above them.
  answeredCalls: (calls: number) => `It came up in ${plural(calls, "sales call that was", "sales calls that were")} won or lost.`,
  lostNote: "“Lost” does not say why: a customer may have left for another reason too.",
  fewCalls: "Few calls: a hint, not proof.",
  seenWith: { sales: (seen: number, of: number) => `Seen with ${seen} of ${plural(of, "salesperson", "salespeople")}.`, service: (seen: number, of: number) => `Seen with ${seen} of your ${of} people in customer service.` },
  // PQ-81.
  answeredWho: "The AI judged which answers were clear and true. These counts take every sales call where it was asked, also where it did no harm.",
  period: (from: string, to: string) => `The conversations are from ${from} to ${to}.`,
  over: (n: number) => `${n === 1 ? "1 conversation did not fit in one report and is" : `${n} conversations did not fit in one report and are`} not counted. Of a long table the newest are kept.`,
  unusable: (n: number) => (n === 1 ? "1 file or row could not be used and is not counted." : `${n} files or rows could not be used and are not counted.`),
  noResult: (n: number) => `Sales calls without a result, in neither won nor lost: ${n}.`,
  firstLook: (n: number) => `From ${plural(n, "conversation", "conversations")} only: a first look, not proof.`,
  order: "Problems are in this order: by how many customers raised them, a lost customer counting twice.",
  // Whose words a quote is.
  who: { customer: "Customer", sales: "Our salesperson", service: "Our customer service" },
  with: (customer: string) => `with ${customer}`,
  // PQ-70: a customer who is only a phone number or an address in the file.
  unnamed: (n: number) => `Customer ${n} without a name`,
  numbered: (n: number) => `Customer ${n}`,
  hideNames: "Hide customers’ names",
  hideNamesHint: "For showing the report to your team. Names inside the words stay as written.",
  allQuotes: (n: number) => `All ${n} quotes`,
  open: "Show in the conversation",
  conversation: (customer: string) => `Conversation with ${customer}`,
  types: { sales: "Sales call", service: "Customer service" },
  results: { won: "Won", lost: "Lost", open: "Still open", "": "Result not given" },
  noDate: "No date",
  loading: "Opening the conversation.",
  notLoaded: "The conversation could not be opened. Close this and try again.",
  more: (n: number) => (n === 1 ? "1 more problem" : `${n} more problems`),
  once: (n: number) => `Mentioned once (${n})`,
  onceNote: "Each came up with one customer only. It may be chance.",
  onePerson: "Seen only, or almost only, with one person. Talk to them in private.",
  // PQ-85, DRAFT. For the owner, who said so on the team list.
  yours: "Seen in your own conversations, so this one is yours to change. Those are the ones you answered first, or that nobody answered.",
  // PQ-87, DRAFT.
  ticket: (number: string) => `ticket ${number}`,
  held: (n: number) => plural(n, "point", "points"),
  noLost: "No conversation here is marked as a lost sale, so this report can’t say who stopped coming back.",
  // PQ-88, DRAFT.
  fromFile: (file: string) => `from the file “${file}”`,
  markLost: "To mark one, press “Change or add conversations”, then “Look and correct” on that conversation. Set its type to “Sales call” and its result to “Lost”. It is then read again.",
  notOwner: "I’m not the owner: close these points",
  you: "You",
  yourMistakes: "This copy shows your own mistakes.",
  ownerKept: "Your own points stay in this line too. If they were shown openly, what is left here would point at a colleague.",
  askOwner: "Are you this person, and the owner? Press “Change or add conversations” and say so on your team list, to read your own points here.",
  // PQ-90, DRAFT. Which tickets of a help desk are read: said before anything is paid, and beside the counts.
  ticketsAll: (n: number, days: string) => (n === 1 ? `The 1 ticket is read${days}.` : `All ${n} tickets are read${days}.`),
  ticketsNewest: (read: number, found: number, days: string) => `The newest ${read} of ${found} tickets are read${days}.`,
  ticketsSome: (read: number, found: number, days: string) => `${read} of ${found} tickets ${read === 1 ? "is" : "are"} read${days}.`,
  ticketsNewer: "Some tickets that did not fit are newer.",
  fromTo: (from: string, to: string) => `, from ${from} to ${to}`,
  onDay: (day: string) => `, all of ${day}`,
  onlyPart: (n: number, all: number) => `Only ${n} of your ${all} conversations are in this report: the newest of a long table.`,
  // "This is wrong", on a problem and on a quote.
  wrongProblem: "What is wrong with this problem?",
  wrongQuote: "What is wrong with this quote?",
  reasons: { not_real: "Not a real problem", fix: "The fix belongs somewhere else", mixed: "These are different problems", quote: "The quote does not show this problem", speaker: "The wrong person is named as the speaker", other: "Something else" },
  marked: (reason: string) => `You marked this as wrong: ${reason}`,
  wrongAbout: (what: string) => `This is wrong: ${what}`,
  unreadable: "Your marks in this browser could not be read. Delete them to start again.",
  marksNotSaved: "This browser could not save your marks. They stay only until you leave this page.",
  deleteMarks: "Delete my marks",
  confirmMarks: "Delete your marks on this report?",
  // The way out of the page.
  download: "Download the report",
  file: "pinquote-report.md",
  print: "Page to print",
  printNow: "Print",
  back: "Back to the report",
  tryOwn: "Read your own conversations",
  // PQ-89, DRAFT. The example of an online shop.
  shopExample: "See an example from a shop’s help desk tickets",
  shopPageTitle: "Pinquote: example report for an online shop",
  shopHeading: "What is costing Fernleaf Lamps its customers",
  shopNote: "Fernleaf Lamps and its tickets are invented, and so are the findings: they were written by hand, not by an AI. Every quote was checked against its ticket and every number counted, as for a real report.",
  // PQ-94, DRAFT. At the top of an example, for somebody who has never heard of Pinquote.
  whatIsIt: "Pinquote reads a small company’s calls and messages and lists what keeps costing it customers.",
  startOwn: "Try it with your own",
  shopRead: (tickets: number, messages: number) => `From the shop’s help desk: ${plural(tickets, "ticket", "tickets")} with ${plural(messages, "message", "messages")}.`,
  otherExample: "See the example of a software company",
  oldDemo: "The demo for product managers",
} as const;

// The answer guide (PQ-61). DRAFT.
export const GUIDE = {
  view: "Answer guide",
  heading: "What to say next time",
  intro: "The questions we answered badly, differently or not at all. Every answer here was said in a conversation or stands in your description. None is made up.",
  asked: "Customers asked",
  // When not all of the quotes are questions.
  told: "Customers said",
  said: "We said",
  clear: "A clear, true answer",
  // How the conversation ended that a clear answer comes from.
  ends: { won: "Sales call, won", lost: "Sales call, lost", open: "Sales call, still open", "": "Sales call, result not given" },
  fromDescription: "From your description",
  nothing: "Nobody has a good answer yet. Decide it once and write it down.",
  notOffered: "The fix is in the offer. A better answer alone will not solve it.",
  different: "Our answers differ. Agree on one.",
  // PQ-85, DRAFT.
  youSaid: "You said",
  yoursDiffer: "Your answers differ. Decide on one.",
  none: "There is no question here that the whole team should answer differently.",
  // PQ-87, DRAFT.
  held: "This guide leaves out what was seen only, or almost only, with one person.",
} as const;

// The follow-up (PQ-62). DRAFT.
export const FOLLOWUP = {
  button: "We fixed this",
  about: (title: string) => `We fixed this: ${title}`,
  date: "When was it fixed?",
  save: "Keep this date",
  cancel: "Cancel",
  remove: "Take this back",
  fixedOn: (date: string) => `You marked this as fixed on ${date}.`,
  before: (customers: number, conversations: number) => `Before: ${plural(customers, "customer", "customers")} in ${plural(conversations, "conversation", "conversations")}.`,
  after: (customers: number, conversations: number) => `Since then: ${plural(customers, "customer", "customers")} in ${plural(conversations, "conversation", "conversations")}.`,
  states: { raised: "Still raised.", not_raised: "Not raised since.", too_early: "Too early to say.", no_date: "We cannot say: a conversation with this problem has no date." },
  undated: (conversations: number) => `${plural(conversations, "conversation has", "conversations have")} no date and ${conversations === 1 ? "is" : "are"} not counted here.`,
  newSince: (date: string) => `First heard on ${date}`,
} as const;

// A recording in a business report (PQ-63): the same two screens with these words. DRAFT.
export const OUR_RECORDING = {
  check: "An AI model guessed who said each sentence. Fix any that are wrong: the report depends on who said what.",
  roles: { interviewer: "Our side", customer: "Customer" },
  added: "The recording is in the list below as text. Check its type, date, customer and result there.",
  full: "There are already 60 conversations. Remove one to add a recording.",
  fullNow: "There are already 60 conversations. Save the words as a text file, throw this transcript away, remove a conversation, and add the file.",
  oneSide: "All sentences are on one side. Mark who said what.",
  saveFirst: "Save the words as a text file, change them there, and add that file.",
  save: "Save the words as a text file",
  person: "Who of your people is it?",
  personUnknown: "Not known",
} as const;

// How to get a conversation out of the program it is in (PQ-67). Only steps read on the program's own page on 2026-12-26. DRAFT.
export const EXPORTS = {
  title: "Where do I find my conversations?",
  help: (program: string) => `Help page: ${program}`,
  programs: [
    { name: "WhatsApp on iPhone", steps: ["Open the chat.", "Tap the name at the top, then “Export chat”.", "Choose “Without media”, then “Save to Files” or mail it to yourself."], note: "You get a .zip file. Add it here as it is.", page: "https://faq.whatsapp.com/1180414079177245/?cms_platform=iphone" },
    { name: "WhatsApp on Android", steps: ["Open the chat.", "Tap the menu with three dots, then “More”, then “Export chat”.", "Choose “Without media”, then how to send it, such as Gmail."], page: "https://faq.whatsapp.com/1180414079177245/?cms_platform=android" },
    { name: "Zoom", steps: ["On the Zoom website, open “Recordings and Transcripts”, then “Cloud recordings”.", "Click the meeting.", "Take the file with the audio transcript (.vtt)."], note: "This needs a paid Zoom account that recorded the call in the cloud with a transcript.", page: "https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0064927" },
    { name: "Microsoft Teams", steps: ["Open the chat of the meeting.", "Choose “Recap”, then “Transcript”.", "Click the arrow beside “Download” and choose .vtt."], note: "Normally only the person who set up the meeting can do this.", page: "https://support.microsoft.com/en-us/teams/meetings/start-stop-and-download-live-transcripts-in-microsoft-teams-meetings" },
    { name: "Google Meet", steps: ["Open the transcript in Google Drive. It is a Google document.", "Choose “File”, then “Download”, then plain text (.txt)."], note: "There is a transcript only if somebody started it in the meeting.", page: "https://support.google.com/meet/answer/12849897?hl=en" },
    // PQ-82. Each step stands on the maker's own help page, read on 27 December 2026.
    { name: "Gmail on a computer", steps: ["Open the email.", "Choose “More”, then “Download message”."], note: "You get one .eml file for each email. Add them here as they are.", page: "https://support.google.com/mail/answer/9261412" },
    { name: "Outlook on the web", steps: ["Select the email.", "Choose “More actions”, then “Download”."], note: "Add the .eml file. A .msg file cannot be read: copy its words into a text file.", page: "https://support.microsoft.com/en-US/Outlook/mail/save-an-outlook-message-as-a-eml-file-a-pdf-file-or-as-a-draft" },
    { name: "Apple Mail on a Mac", steps: ["Select the email.", "Choose “File”, then “Save As”.", "As the format, choose “Raw Message Source”."], page: "https://support.apple.com/guide/mail/save-emails-as-files-or-pdfs-mlhlp1044/16.0/mac/15.0" },
    { name: "A whole email conversation", steps: [], note: "To add it as one conversation, copy the emails into one text file (.txt), the oldest first. Above each write three lines: “From: the name”, “Date: 14 May 2026” and “Subject: the subject”." },
    // PQ-86, DRAFT. Each step stands on the maker's own help page, read on 27 December 2026.
    { name: "Zendesk", steps: ["In Admin Center, choose “Account” in the sidebar, then “Tools”, then “Reports”.", "Open the “Export” tab.", "Choose “JSON export”, pick the dates and your tickets, then “Export”.", "Zendesk emails you a link to a .zip file. Add it here as it is."], note: "Only an admin can do this, Zendesk Support has to switch it on first, and not every plan has it. A table saved from a view holds no messages. Zendesk does not publish every detail of this file, so check what the page says it read.", page: "https://support.zendesk.com/hc/en-us/articles/4408886165402" },
    { name: "Freshdesk", steps: ["Open the “Tickets” tab and the view “All tickets”.", "Choose “Export” at the top right.", "Choose CSV. Tick the ticket ID, the requester’s name, the created time, the source and, under “Show multiline text fields”, “Description”."], note: "This table holds the first message of each ticket, not the answers. The XML file of the account export cannot be read. A file from Freshdesk’s API, as JSON, can.", page: "https://support.freshdesk.com/support/solutions/articles/225158" },
    { name: "Intercom", steps: ["Open “Settings”, then “Data”, “Imports & exports” and “Export data”, and choose “New data export”.", "As the output format choose JSON, and as the destination your Amazon S3 or Google Cloud Storage.", "Download the files from there and add them here."], note: "This needs an administrator and a storage account. The text and PDF files of single conversations cannot be read as such: copy their words into a text file.", page: "https://intercom.com/help/en/articles/7029721-export-conversations-data-to-amazon-s3" },
    { name: "HubSpot Service", steps: ["Open “CRM”, then “Tickets”, and the view with all your tickets.", "Open “View settings”, then under “Sharing” choose “Export”.", "Choose CSV and add the properties “Ticket description”, “Create date” and the contact’s name."], note: "This table holds the first message of each ticket, not the answers, and the column with the contact’s name must be headed “Customer”. HubSpot saves no file of whole conversations. A file from HubSpot’s API, as JSON, can be read.", page: "https://knowledge.hubspot.com/import-and-export/export-records" },
    { name: "Gorgias", steps: ["Choose “Analytics” in the menu at the top left and open a report.", "Click a number to see its tickets.", "Choose “Export”, then “Export with message content”."], note: "Only the owner, admins and leads can do this. It covers the last 30 days and no internal notes. Gorgias does not publish the headings of this table: if the page cannot read it, rename them to Date, Author, Message and Ticket.", page: "https://docs.gorgias.com/en-US/analyze-your-gorgias-metrics-with-the-drill-down-338008" },
    { name: "Another help desk program", steps: [], note: "A table (.csv) can be read with one row for each message: a time, who wrote and the message, and a ticket number if it holds several tickets. A column such as “Public” or “Private” keeps internal notes out. With one row for each ticket it needs a ticket number, the customer’s name and the description." },
  ],
} as const;

// The way from files to a report (PQ-60, and PQ-58 item 5). DRAFT.
export const WORK = {
  pageTitle: "Pinquote: your report",
  heading: "Your report",
  intro: "Describe your business, add your conversations, and read what is costing you customers. Your text is sent only when you press the button at the end. A recording is sent earlier, when you ask for its text.",
  example: "See the example report",
  steps: { business: "1. Your business", files: "2. Your conversations", read: "3. Read them" },
  description: "What do you sell, to whom, and what do you promise?",
  descriptionHint: "Add prices, contract terms, delivery times and the facts your team should know. Five sentences are enough to start.",
  // PQ-67. An invented business.
  descriptionExample: "Example: “We rent coffee machines to offices in Leeds. A machine costs £40 a month, for at least one year. We deliver within five working days. Repairs are free, and we come within two days.”",
  people: "Who talks to your customers?",
  peopleHint: "One name on each line, as it stands in your conversations. It tells us which side is yours. This list stays in this browser and is not in the report you download or print. A copy you save holds it.",
  personName: (n: number) => `Name of person ${n}`,
  personExample: "Ana Ruiz",
  personRole: (n: number) => `Where person ${n} works`,
  roles: { sales: "Sales", service: "Customer service", "": "Something else" },
  addPerson: "Add a person",
  // PQ-85, DRAFT.
  owner: "This is me, I’m the owner",
  ownerOf: (name: string) => `This is me, I’m the owner: ${name}`,
  ownerAsk: "Is this you, and is the business yours?",
  // PQ-88, DRAFT.
  ownerConfirm: "Only the owner should open this. Is this your own name?",
  ownerSaid: "What is seen only with you is shown to you openly, with its quotes.",
  // PQ-86, DRAFT. What was read from a help desk's file, and what was not.
  deskRead: (file: string, tickets: number, messages: number) => `${file}: ${plural(tickets, "ticket", "tickets")} with ${plural(messages, "message", "messages")} found.`,
  // PQ-87, DRAFT.
  leftAtButton: (n: number) => (n === 1 ? "1 more conversation did not fit and will not be read." : `${n} more conversations did not fit and will not be read.`),
  deskUnnamed: "This file does not name your people: their answers show as “Customer service”. The report still sees which answers are from the same person, but it cannot know which are yours.",
  deskLeft: (what: string) => `Left out: ${what}.`,
  deskNotes: (n: number) => plural(n, "internal note", "internal notes"),
  deskAuto: (n: number) => plural(n, "automatic message", "automatic messages"),
  deskUnknown: (n: number) => `${plural(n, "message", "messages")} where the file does not say clearly who wrote or whether it is public`,
  deskNothing: (n: number) => plural(n, "empty message", "empty messages"),
  deskNoCustomer: (n: number) => `${plural(n, "ticket", "tickets")} without a word from a customer`,
  deskNever: "Internal notes are never sent and never quoted.",
  deskUnmarked: "No column in this table marks internal notes, so every message was read. Open a conversation to see what will be sent.",
  deskPerTicket: "This table has one row for each ticket, so only the description was read, as the customer’s words. A ticket that your team typed in would be read the same way.",
  removePerson: (name: string) => `Remove person: ${name}`,
  descriptionLong: (over: number) => `The description is ${over} characters too long.`,
  team: (names: string) => `Your team, with the names in your description: ${names}. This list stays in this browser.`,
  noTeam: "No names yet. Without them you choose your side in every conversation yourself.",
  add: (most: number) => `Add files: up to ${most} conversations`,
  addHint: "Pick many at once. It can be plain text, the subtitle file of a call, a saved email, a WhatsApp chat, a table of messages or a help desk’s ticket file. A date, a customer and “won” or “lost” in a file name are read too.",
  leftOut: (files: number, most: number) => `${plural(files, "conversation was", "conversations were")} left out: at most ${most} fit in one report.`,
  count: (ready: number, all: number) => `${ready} of ${plural(all, "conversation", "conversations")} ready.`,
  onlyOpen: "Show only those that need you",
  // PQ-91, DRAFT.
  readyTickets: (n: number) => `Show the ${n} tickets that are ready`,
  // PQ-92, DRAFT. A newer file when the list is full.
  newerAsk: "Read the newer ones instead?",
  newerGo: (n: number, days: string) => `Would go: ${plural(n, "older ticket", "older tickets")}${days}.`,
  newerCome: (n: number, days: string) => `Would come: ${plural(n, "newer ticket", "newer tickets")}${days}.`,
  newerYes: "Read the newer ones",
  newerNo: "Keep these",
  swapped: (n: number) => (n === 1 ? "1 newer ticket is in and 1 older one is out." : `${n} newer tickets are in and ${n} older ones are out.`),
  swapBack: "Take it back",
  ready: "Ready",
  needsYou: "Needs you",
  type: "Type",
  date: "Date",
  customer: "Customer",
  result: "Result of the sales call",
  ours: "Who is on your side?",
  sideRight: "Yes, this is right",
  oneTalk: "It is one conversation",
  open: "Look and correct",
  leaveHint: "A line you leave out is not sent and is not in the report.",
  leaveOut: "Leave out",
  putBack: "Put back",
  leaveOutLine: (n: number) => `Leave out line ${n}`,
  putBackLine: (n: number) => `Put back line ${n}`,
  alike: (name: string) => `Is this the same customer as ${name}?`,
  useName: "Yes, the same customer",
  closeOne: "Close",
  sent: "Read what will be sent",
  remove: "Remove",
  removeOne: (file: string) => `Remove ${file}`,
  removeBad: "Remove all files that cannot be used",
  problems: {
    empty: "This file is empty. Save the conversation again and add it once more.",
    not_text: "This is not a text file. Photos, PDF and Word files cannot be read. Save the conversation as plain text (.txt).",
    too_big: "This text is too long for one conversation. Split it into one file for each conversation.",
    unreadable: "This file could not be opened. It may have been moved. Add it again.",
    twice: "The same conversation is in the list already.",
    too_long: `This conversation is too long: at most 60,000 characters and ${lines} turns. Leave out parts that do not matter.`,
    no_speakers: "No speakers were found. Write each turn as “Name: words” on a line of its own.",
    one_speaker: "Only one speaker was found. Write each turn as “Name: words”, with both sides.",
    no_side: "None of the speakers is in your team list. Choose who is on your side.",
    no_customer: "Everybody is on your side. Leave out the customer when you choose.",
    short_call: "This call is too short: at least 10 turns.",
    short_chat: "This is too short: at least 3 messages, from both sides.",
    customer: "Type the name of the customer.",
    // PQ-67.
    // PQ-86, DRAFT.
    desk: "This .json file is not one Pinquote knows. It reads the ticket files of Zendesk, Freshdesk, Intercom, HubSpot and Gorgias, as said under “Where do I find my conversations?”.",
    desk_empty: "No words from a customer were found in this file. What was left out is said above the list. If customers did write, save the tickets again with all their messages and add the new file.",
    // PQ-91, DRAFT.
    broken: "This file is damaged or was cut off, so nothing in it was read. Save it again and add the new file.",
    big_export: "This file is too large to read. Save a shorter time, such as one month, and add that file.",
    copy: "This is a saved copy of a report. Open it with “Open a copy” further down.",
    table: "This table cannot be read as messages. If it holds no words from customers, remove it. If it does, its first row must name the columns, with one for the time, one for who wrote and one for the message, such as “Date, Author, Message”.",
    date: "A day in this conversation can be read in two ways. Choose the right one.",
    zip: "This .zip file could not be opened. Open it on your computer, and add the text file that is in it.",
    check: "One of the speakers may be on your side. Check who is.",
    // PQ-72.
    same: "This may be a conversation that is in the list already.",
    // PQ-76.
    several: "This table has messages of more than one customer, and no column that says which belong together, such as “Ticket”. Add that column and choose the file again, or say that it is one conversation.",
    mail: "This saved email could not be read: it has no sender, no date or no plain text. Copy its words into a text file, as “Where do I find my conversations?” says.",
    sent: "This is a mail you sent, so the customer's words are not in it. Add the mail they sent.",
  },
  maybeSame: (file: string, added: number) => `Is it the one from “${file}”? ${added === 0 ? "Nothing in it is new." : added === 1 ? "Then 1 message in it is new." : `Then ${added} messages in it are new.`}`,
  isSame: "Yes, the same",
  notSame: "No, another conversation",
  grown: (messages: number) => `This chat was already here. ${messages === 1 ? "1 new message was" : `${messages} new messages were`} added.`,
  onlyNew: "Only the new messages will be read. What was read before stays.",
  // PQ-67: a chat that goes over more than one day.
  means: (written: string, day: string) => `“${written}” is ${day}`,
  span: (from: string, to: string, used: string) => `This chat goes from ${from} to ${to}. ${used ? `Its date in the report is ${used}.` : "It has no date in the report."}`,
  part: (n: number, of: number) => `Part ${n} of ${of} of this chat. It was divided where nobody wrote for 14 days or more.`,
  joinParts: "Make it one conversation again",
  // PQ-69.
  noResult: (calls: number) => (calls === 1 ? "1 sales call has no result yet. Did you win or lose it? The report needs this to compare won and lost calls." : `${calls} sales calls have no result yet. Which did you win or lose? The report needs this to compare won and lost calls.`),
  consent: "I am allowed to share these conversations. I agree that my description, without the team’s names, and the lines of each conversation go to this site’s server and to Anthropic, to an AI model, Claude Haiku 5.5. The server keeps nothing. Anthropic may keep what is sent for up to 30 days, and longer in some cases.",
  consentNote: "Email addresses and phone numbers are removed first. Code can miss some, and names inside the lines are sent as written.",
  consentRest: "Everything else in a line goes as written, also bank, health or money details.",
  start: (conversations: number) => `Read ${plural(conversations, "conversation", "conversations")}`,
  goOn: (conversations: number) => `Go on with ${plural(conversations, "conversation", "conversations")}`,
  finish: "Make the report",
  about: (minutes: number) => `This takes about ${plural(minutes, "minute", "minutes")}.`,
  stillNeeded: "Still needed:",
  needs: { description: "a description of your business", files: "at least one conversation that is ready", recording: "the text of your recording", tick: "the tick in the box above", code: "the access code" },
  // PQ-64, only where the site lets visitors try it.
  free: `Without an access code you can have ${TRY_CONVERSATIONS} conversations read today.`,
  freeMost: `at most ${TRY_CONVERSATIONS} conversations, or an access code`,
  skips: (files: number) => `${plural(files, "file needs", "files need")} you and will be left out for now.`,
  progress: (done: number, all: number) => `${done} of ${all} read.`,
  left: (minutes: number) => `About ${plural(minutes, "minute", "minutes")} left. Keep this page open.`,
  leftLess: "Less than a minute left. Keep this page open.",
  grouping: "All read. Putting the problems together. This can take a minute or two.",
  stop: "Stop",
  stopped: "Stopped. What is read is kept, and you can go on later.",
  // PQ-82.
  attached: (names: string) => `Attached and not read: ${names}.`,
  // PQ-81.
  asItIs: "Read it as it is",
  asItIsHint: "For a short exchange or call, or a message that nobody answered.",
  allAsTheyAre: (n: number) => `Read all ${n} short ones as they are`,
  sameSide: "A name you tick here is ticked in your other conversations that have no side yet.",
  failedNext: "Try again. If it fails again, make the report without them.",
  failed: (conversations: number) => (conversations === 1 ? "1 conversation could not be read." : `${conversations} conversations could not be read.`),
  retry: "Try them again",
  without: "Make the report without them",
  changed: "Something was changed while it was read. What is read is kept. Press the button to go on.",
  otherTab: "Your report is being made in another tab. Wait until it is done there.",
  noAnswer: "The server took too long to answer. Try again in a few minutes.",
  sides: (ours: string, theirs: string) => `Your side: ${ours || "not chosen"}. Customer: ${theirs || "nobody"}.`,
  unreachable: "The server cannot be reached. Check your internet connection. What is read is kept, and you can go on from there.",
  notSaved: "This browser could not save your work. It stays only until you leave this page.",
  broken: "What this browser had saved could not be read.",
  change: "Change or add conversations",
  toReport: "Back to your report",
  deleteAll: "Delete everything",
  confirmDelete: "Delete your description, conversations, report and marks from this browser?",
  notDeleted: "This browser could not delete what it saved. Clear this site’s data in your browser’s settings.",
} as const;

// A copy of the report for another device (PQ-73). DRAFT.
export const COPY = {
  title: "Take your report with you",
  about: "Your report is only in this browser. Save a copy to open it on another device, or to keep it if this browser is cleared. Nothing is sent anywhere.",
  warning: "The file holds your customers’ words and names, and the names of your team. Whoever has the file can read them.",
  save: "Save a copy",
  open: "Open a copy",
  confirm: "Open this copy? It takes the place of the description, conversations, report and marks that are in this browser now.",
  marksMissing: "Your marks and notes could not be read, so they are not in the copy.",
  opened: (conversations: number) => `The copy is open: ${plural(conversations, "conversation", "conversations")}.`,
  wrong: {
    unread: "This browser could not read the file. Choose it again.",
    no_room: "This browser can’t keep this copy: there is no room for it, or saving is switched off. What was here before is still here.",
    too_big: "This file is too large to be a copy of a report.",
    not_copy: "This file is not a copy of a report. Choose the file that “Save a copy” made. Its name is “pinquote-copy.json”, unless you changed it.",
    newer: "This copy was made by a newer version of Pinquote. Reload this page and try again.",
    damaged: "This copy is damaged or was changed, so it can’t be opened. What is in this browser stays as it is.",
  },
} as const;
