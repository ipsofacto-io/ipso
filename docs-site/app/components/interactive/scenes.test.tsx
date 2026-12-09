import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { auditAnswers } from "./bitemporal";
import { BitemporalScrubber } from "./BitemporalScrubber";
import { EdrGateSimulator } from "./EdrGateSimulator";
import { GATE_FINGERPRINT } from "./gate";
import { QuickstartTerminal } from "./QuickstartTerminal";
import { RiveScene } from "./RiveScene";
import { effectiveDecisions } from "./scope";
import { ScopeWaiverExplorer } from "./ScopeWaiverExplorer";
import { PipelineScene } from "./scenes";

describe("interactive scenes", () => {
  it("steps through the quickstart and shows the init line", async () => {
    const user = userEvent.setup();
    render(<QuickstartTerminal />);
    expect(screen.getByText("Installed ipso from ipsofacto-io/tap.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByText("wrote .ipso/config.yaml")).toBeInTheDocument();
  });

  it("rejects a public ACL and shows a filled receipt", async () => {
    const user = userEvent.setup();
    render(<EdrGateSimulator />);
    await user.click(screen.getByRole("button", { name: "Public ACL" }));
    expect(screen.getByText("Rejected")).toBeInTheDocument();
    expect(screen.getByText(new RegExp(GATE_FINGERPRINT))).toBeInTheDocument();
    expect(screen.queryByText("[hash]")).not.toBeInTheDocument();
  });

  it("answers Q1 from the valid time without rewriting the record", () => {
    expect(auditAnswers("2026-02-01", "2026-01-15").q1).toMatch(/not in force|No decision is in force/);
    expect(auditAnswers("2026-04-01", "2026-01-15").q1).toMatch(/no public buckets/i);
    expect(auditAnswers("2026-10-01", "2026-09-01").q4).toMatch(/supersedes/i);
    expect(auditAnswers("2026-04-01", "2026-01-15").q4).toMatch(/not known/);
    expect(auditAnswers("2026-10-01", "2026-06-01").q1).toMatch(/no public buckets is in force/i);
    expect(auditAnswers("2026-10-01", "2026-06-01").q3).toMatch(/including website hosting/);
  });

  it("renders the scrubber questions", () => {
    render(<BitemporalScrubber />);
    expect(screen.getByText("Q1. In force at this valid time, as known then")).toBeInTheDocument();
    expect(screen.getByText("Q5. Waivers as known then")).toBeInTheDocument();
  });

  it("waives one decision and keeps the parent", async () => {
    const user = userEvent.setup();
    expect(effectiveDecisions(false).every((row) => row.verdict === "applies")).toBe(true);
    expect(effectiveDecisions(true).find((row) => row.scope === "repo payments")?.verdict).toBe("waived");
    expect(effectiveDecisions(true).find((row) => row.scope === "org acme")?.verdict).toBe("applies");
    render(<ScopeWaiverExplorer />);
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByText("Waived until 2026-07-01")).toBeInTheDocument();
  });

  it("falls back to the SVG when no rive file is set", () => {
    render(
      <RiveScene artboard="Pipeline" stateMachine="Flow" label="Record, compiler, and gate">
        <PipelineScene />
      </RiveScene>,
    );
    expect(screen.getByText("Record")).toBeInTheDocument();
    expect(screen.getByText("Gate")).toBeInTheDocument();
  });
});
