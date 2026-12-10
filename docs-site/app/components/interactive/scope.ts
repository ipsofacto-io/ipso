export type ScopeLevel = "org" | "domain" | "repo" | "path";

export interface ScopeNode {
  level: ScopeLevel;
  name: string;
  /** The decision recorded at this scope, or null when the scope adds none. */
  decision: string | null;
  /** A file that sits in this scope and in no narrower one. */
  file: string;
}

/** One branch of the tree, widest first. */
export const SCOPE_NODES: ScopeNode[] = [
  { level: "org", name: "acme", decision: "New datastores are PostgreSQL.", file: "website/index.html" },
  { level: "domain", name: "platform", decision: null, file: "infra/README.md" },
  { level: "repo", name: "payments", decision: "Buckets are not public.", file: "payments/main.tf" },
  { level: "path", name: "internal/", decision: "No cross-service import.", file: "payments/internal/ledger.go" },
];

export const WAIVER_UNTIL = "1 Jul";

export interface EffectiveDecision {
  level: ScopeLevel;
  decision: string;
  waived: boolean;
}

export function depthOf(level: ScopeLevel): number {
  return SCOPE_NODES.findIndex((node) => node.level === level);
}

/** The decisions in force on the file of `level`: every decision from the org down to that scope. The waiver pauses the repo decision only. */
export function effectiveDecisions(level: ScopeLevel, waiverOn: boolean): EffectiveDecision[] {
  return SCOPE_NODES.slice(0, depthOf(level) + 1).flatMap((node) => (node.decision ? [{ level: node.level, decision: node.decision, waived: waiverOn && node.level === "repo" }] : []));
}

/** One sentence on what the reader sees. */
export function scopeSentence(level: ScopeLevel, waiverOn: boolean): string {
  const untouched = waiverOn ? " The waiver does not touch it." : "";
  switch (level) {
    case "org":
      return `This file is outside platform, so only the org decision applies.${untouched}`;
    case "domain":
      return `This file is in platform, which adds nothing. The org decision applies.${untouched}`;
    case "repo":
      return waiverOn ? `The waiver pauses the repo decision until ${WAIVER_UNTIL}. The org decision still applies.` : "The payments repo adds its own decision. Two apply.";
    case "path":
      return waiverOn ? `The waiver pauses the repo decision until ${WAIVER_UNTIL}. The other two still apply.` : "The internal/ path adds one more and erases nothing. All three apply.";
  }
}
