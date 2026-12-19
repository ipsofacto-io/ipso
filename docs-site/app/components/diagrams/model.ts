export type Tool = "terraform" | "opentofu" | "github" | "gitlab" | "azure-pipelines" | "backstage" | "kubernetes" | "eslint" | "semgrep" | "archunit" | "atlantis" | "postgresql" | "opentelemetry";

export interface Point {
  title: string;
  detail: string;
  icon?: "file" | "check" | "lock" | "clock" | "user" | "network" | "terminal" | "branch" | "book" | "server" | "search" | "code" | "archive";
  tool?: Tool;
  href?: string;
  failure?: boolean;
  optional?: boolean;
}

// Read order follows the relationship, including when the diagram stacks vertically.
export type Diagram = { caption: string } & (
  | { kind: "sequence" | "timeline" | "boundaries"; points: [Point, Point, Point] }
  | { kind: "join" | "fork"; pair: [Point, Point]; action: Point; single: Point }
  | { kind: "map"; root: string; branches: Point[] }
);
