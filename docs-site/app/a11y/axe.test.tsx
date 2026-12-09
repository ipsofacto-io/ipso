import { readFileSync } from "node:fs";
import { join } from "node:path";

import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import type { Root } from "fumadocs-core/page-tree";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";

import { BitemporalScrubber } from "../components/interactive/BitemporalScrubber";
import { EdrGateSimulator } from "../components/interactive/EdrGateSimulator";
import { QuickstartTerminal } from "../components/interactive/QuickstartTerminal";
import { RiveScene } from "../components/interactive/RiveScene";
import { ScopeWaiverExplorer } from "../components/interactive/ScopeWaiverExplorer";
import { PipelineScene } from "../components/interactive/scenes";
import { DocsShell } from "../shell/DocsShell";

const RULES: axe.RunOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
  rules: { "color-contrast": { enabled: false } },
};

const tree: Root = {
  name: "Docs",
  children: [
    { type: "page", name: "Home", url: "/" },
    {
      type: "folder",
      name: "Tutorials",
      children: [{ type: "page", name: "Quickstart", url: "/tutorials/quickstart" }],
    },
  ],
};

function renderAt(ui: ReactNode) {
  const router = createMemoryRouter([{ path: "*", element: ui }]);
  return render(<RouterProvider router={router} />);
}

function reported(results: axe.AxeResults): string[] {
  return results.violations.flatMap((violation) => violation.nodes.slice(0, 3).map((node) => `${violation.id}: ${node.target.join(" ")} ${node.html.slice(0, 160)}`));
}

describe("the document shell", () => {
  it("names the language and does not lock the zoom", () => {
    const page = readFileSync(join(process.cwd(), "app/root.tsx"), "utf8");
    expect(page).toContain('lang="en"');
    expect(page).toContain("width=device-width, initial-scale=1");
    expect(page).not.toContain("maximum-scale");
    expect(page).not.toContain("user-scalable=no");
  });

  it("has no WCAG 2.2 A or AA violations in the shell", async () => {
    document.documentElement.lang = "en";
    document.title = "ipso docs";
    renderAt(
      <DocsShell title="Quickstart" description="Install and check." url="/tutorials/quickstart" tree={tree} toc={[{ title: "What you do", url: "#what-you-do", depth: 2 }]}>
        <p>A short page.</p>
      </DocsShell>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Quickstart" })).toBeInTheDocument();
    expect(reported(await axe.run(document, RULES))).toEqual([]);
  });

  it("has no WCAG 2.2 A or AA violations in the five scenes", async () => {
    document.documentElement.lang = "en";
    document.title = "ipso docs";
    renderAt(
      <div>
        <QuickstartTerminal />
        <EdrGateSimulator />
        <BitemporalScrubber />
        <ScopeWaiverExplorer />
        <RiveScene artboard="Pipeline" stateMachine="Flow" label="Record, compiler, and gate">
          <PipelineScene />
        </RiveScene>
      </div>,
    );
    expect(reported(await axe.run(document, RULES))).toEqual([]);
  });
});
