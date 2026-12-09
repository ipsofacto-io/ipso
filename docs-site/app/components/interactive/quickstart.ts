export interface QuickstartStep {
  command: string;
  output: string;
  note: string;
}

export const QUICKSTART_STEPS: QuickstartStep[] = [
  {
    command: "brew install ipsofacto-io/tap/ipso",
    output: "Installed ipso from ipsofacto-io/tap.",
    note: "Installs the CLI. The bottle name depends on the machine. A Go install or a release binary is the other way.",
  },
  {
    command: "ipso init",
    output: "wrote .ipso/config.yaml",
    note: "Creates .ipso/config.yaml when it is missing. If it already exists, the command prints that and exits 0.",
  },
  {
    command: "ipso check",
    output: "docs/decisions/use-tls.md: ok",
    note: "Validates every EDR file the config matches. A valid file prints <path>: ok.",
  },
];
