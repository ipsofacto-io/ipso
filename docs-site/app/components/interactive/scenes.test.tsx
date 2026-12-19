import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { auditAnswers } from "./bitemporal";
import { BitemporalScrubber } from "./BitemporalScrubber";
import { EdrGateSimulator } from "./EdrGateSimulator";
import { effectiveDecisions, scopeSentence } from "./scope";
import { ScopeWaiverExplorer } from "./ScopeWaiverExplorer";
import { dwellMs } from "./Scene";
import { HookScene, PipelineScene, ScopeScene, TerminalScene, TimelineScene } from "./scenes";

describe("interactive blocks", () => {
  it("serves completed scenes without requiring JavaScript to reveal the outcome", () => {
    for (const Picture of [PipelineScene, HookScene, TerminalScene, ScopeScene, TimelineScene]) {
      const html = renderToStaticMarkup(<Picture />);
      const doc = new DOMParser().parseFromString(html, "text/html");
      expect(doc.querySelectorAll(".sc-all li").length).toBeGreaterThanOrEqual(4);
      expect(doc.querySelector('.sc-reveal[data-on="false"], .sc-controls')).toBeNull();
    }
  });

  it("answers the five questions from two dates without rewriting the record", () => {
    expect(auditAnswers("2026-02-01", "2026-01-15").q1.short).toBe("Nothing in force");
    const before = auditAnswers("2026-10-01", "2026-06-01");
    expect(before.q1.short).toBe("No public buckets");
    expect(before.q2.changed).toBe(true);
    expect(before.q2.detail).toMatch(/including website hosting/);
    expect(before.q3.short).toBe("No public buckets, including website hosting");
    expect(before.q4.short).toBe("Not yet.");
    const after = auditAnswers("2026-10-01", "2026-09-01");
    expect(after.q1.short).toMatch(/including website hosting/);
    expect(after.q2.changed).toBeUndefined();
    expect(after.q4.short).toBe("Yes, on 1 Sep.");
    expect(auditAnswers("2026-06-15", "2026-06-01").q5.short).toBe("Yes, on this day.");
    expect(auditAnswers("2026-06-15", "2026-01-15").q5.short).toBe("No waiver is known yet.");
    expect(auditAnswers("2026-06-15", "2026-01-15").q3.short).toMatch(/waived until 1 Jul/);
  });

  it("changes the answers when a known date is picked", async () => {
    const user = userEvent.setup();
    render(<BitemporalScrubber />);
    expect(screen.getByText("Has that answer changed since?")).toBeInTheDocument();
    expect(screen.getByText("Yes, it has changed.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "1 Jun" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "1 Sep" }));
    expect(screen.getByText("Yes, on 1 Sep.")).toBeInTheDocument();
    expect(screen.getByText("No, it is the same today.")).toBeInTheDocument();
  });

  it("rejects a public ACL and says why", async () => {
    const user = userEvent.setup();
    render(<EdrGateSimulator />);
    expect(screen.getByText("The ACL is private, so the decision holds.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Public ACL" }));
    expect(screen.getByText("Rejected")).toBeInTheDocument();
    expect(screen.getByText("The ACL is public-read, which the decision forbids.")).toBeInTheDocument();
    expect(screen.getByText("This snippet sets the ACL to public-read.")).toBeInTheDocument();
  });

  it("adds decisions deeper in the tree and waives one without the parent", async () => {
    const user = userEvent.setup();
    expect(effectiveDecisions("org", false).map((row) => row.level)).toEqual(["org"]);
    expect(effectiveDecisions("domain", false).map((row) => row.level)).toEqual(["org"]);
    expect(effectiveDecisions("path", false).every((row) => !row.waived)).toBe(true);
    expect(effectiveDecisions("path", true).find((row) => row.level === "repo")?.waived).toBe(true);
    expect(effectiveDecisions("path", true).find((row) => row.level === "org")?.waived).toBe(false);
    render(<ScopeWaiverExplorer />);
    expect(screen.getByText(scopeSentence("path", false))).toBeInTheDocument();
    await user.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("waived until 1 Jul")).toBeInTheDocument();
    expect(screen.getByText(scopeSentence("path", true))).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "website/index.html" }));
    expect(screen.getByText("This file is outside platform, so only the org decision applies. The waiver does not touch it.")).toBeInTheDocument();
  });

  it("plays the pipeline from its first sentence and pauses", async () => {
    const user = userEvent.setup();
    render(<PipelineScene />);
    expect(screen.getByText("The record states the decision: no public bucket ACL.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Step 1 of 4" })).toHaveAttribute("aria-current", "step");
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("jumps to a step from the progress bar and steps back", async () => {
    const user = userEvent.setup();
    render(<HookScene />);
    await user.click(screen.getByRole("button", { name: "Step 4 of 5" }));
    expect(screen.getByText("With mode: warn, a person is asked, where the agent can ask.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Previous step" }));
    expect(screen.getByText("With mode: block, the edit is denied. Nothing is written.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next step" }));
    await user.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByText("The hook is one laptop. Plan and tree engines on the PR stay the merge gate.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next step" })).toBeDisabled();
  });

  it("stops on the last step instead of looping", async () => {
    vi.useFakeTimers();
    try {
      render(<TimelineScene />);
      for (let step = 0; step < 6; step += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(dwellMs("x".repeat(200)));
        });
      }
      expect(screen.getByRole("button", { name: "Replay" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Step 4 of 4" })).toHaveAttribute("aria-current", "step");
      expect(screen.getByText("The first row is not rewritten. What was known in January stays.")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the whole picture and every sentence when reduced motion is requested", () => {
    const query = {
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    vi.stubGlobal("matchMedia", () => query);
    try {
      render(<ScopeScene />);
      expect(screen.getByRole("button", { name: "Replay" })).toBeInTheDocument();
      expect(screen.getByText("The org decision applies to everything underneath it.")).toBeInTheDocument();
      expect(screen.getByText("A waiver pauses one decision until 1 July. The other two stay in force.")).toBeInTheDocument();
      expect(screen.getByText("waiver until 1 Jul").closest(".sc-reveal")).toHaveAttribute("data-on", "true");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("renders the hook and the quickstart sequences", () => {
    render(
      <>
        <HookScene />
        <TerminalScene />
      </>,
    );
    expect(screen.getByText("An agent is about to write float64 into services/pay.go.")).toBeInTheDocument();
    expect(screen.getByText("PreToolUse")).toBeInTheDocument();
    expect(screen.getByText("Install the CLI.")).toBeInTheDocument();
    expect(screen.getByText("docs/decisions/money-is-int64.md: ok")).toBeInTheDocument();
  });

  it("gives a long sentence more time than a short one", () => {
    expect(dwellMs("Install the CLI.")).toBeLessThan(dwellMs("A waiver pauses one decision until 1 July. The other two stay in force."));
    expect(dwellMs("x".repeat(500))).toBe(6500);
  });
});
