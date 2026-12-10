export interface ScopeNode {
  id: string;
  label: string;
  decision: string;
}

export const SCOPE_NODES: ScopeNode[] = [
  { id: "org", label: "org acme", decision: "New datastores are PostgreSQL." },
  { id: "domain", label: "domain platform", decision: "Inherits the org decision. No extra decision." },
  { id: "repo", label: "repo payments", decision: "Buckets are not public." },
  { id: "path", label: "path internal/", decision: "No cross-service import." },
];

export interface EffectiveDecision {
  scope: string;
  decision: string;
  verdict: "applies" | "waived";
}

export function effectiveDecisions(waiverOn: boolean): EffectiveDecision[] {
  return [
    { scope: "org acme", decision: "New datastores are PostgreSQL.", verdict: "applies" },
    { scope: "repo payments", decision: "Buckets are not public.", verdict: waiverOn ? "waived" : "applies" },
    { scope: "path internal/", decision: "No cross-service import.", verdict: "applies" },
  ];
}
