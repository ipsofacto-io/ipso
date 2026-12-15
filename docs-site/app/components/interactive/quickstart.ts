export interface QuickstartStep {
  command: string;
  output: string;
}

export const QUICKSTART_STEPS: QuickstartStep[] = [
  {
    command: "go install github.com/ipsofacto-io/ipso/cmd/ipso@v0.6.0",
    output: "Make sure the Go binary directory is on PATH.",
  },
  {
    command: "ipso init",
    output: "wrote .ipso/config.yaml",
  },
  {
    command: "ipso check",
    output: "docs/decisions/money-is-int64.md: ok",
  },
];
