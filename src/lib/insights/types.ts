export const KINDS = ["pain", "request", "churn_risk", "praise"] as const;
export type Kind = (typeof KINDS)[number];

export const SEVERITIES = ["blocker", "major", "minor"] as const;
export type Severity = (typeof SEVERITIES)[number];

/** For example { plan: "Pro", size: "8", country: "IN", role: "agency owner" }. */
export type Tags = Record<string, string>;

export type Customer = { id: string; name: string; tags: Tags };
