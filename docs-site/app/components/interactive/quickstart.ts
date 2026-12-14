export interface QuickstartStep {
  command: string;
  output: string;
}

export const QUICKSTART_STEPS: QuickstartStep[] = [
  {
    command: "brew install ipsofacto-io/tap/ipso",
    output: "Installed ipso from ipsofacto-io/tap.",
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
