import { readFileSync } from "node:fs";
import { join } from "node:path";

import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import type { Root } from "fumadocs-core/page-tree";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";

import { CiFigure, CompilerFigure, DecisionFigure } from "../components/AdoptionFigures";
import { ArchitectureFigure } from "../components/ArchitectureFigure";
import { BitemporalScrubber } from "../components/interactive/BitemporalScrubber";
import { EdrGateSimulator } from "../components/interactive/EdrGateSimulator";
import { ScopeWaiverExplorer } from "../components/interactive/ScopeWaiverExplorer";
import { HookScene, PipelineScene, ScopeScene, TerminalScene, TimelineScene } from "../components/interactive/scenes";
import { mdxComponents } from "../mdx";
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

  it("gives both widths of a guide diagram one accessible description", () => {
    const Image = mdxComponents.img;
    const description = "Approved checks reach the repository before compilation.";
    render(<Image src="/diagrams/ipso/deliver.svg" alt={description} />);
    const image = screen.getByRole("img", { name: description });
    expect(image).toHaveAttribute("src", "/diagrams/ipso/deliver.svg");
    const narrow = image.closest("picture")?.querySelector("source");
    expect(narrow).toHaveAttribute("srcset", "/diagrams/ipso/deliver-narrow.svg");
    expect(narrow).toHaveAttribute("media", "(max-width: 640px)");
  });

  it("has no WCAG 2.2 A or AA violations in the figures, interactive blocks and scenes", async () => {
    document.documentElement.lang = "en";
    document.title = "ipso docs";
    renderAt(
      <div>
        <ArchitectureFigure />
        <CiFigure />
        <CompilerFigure />
        <DecisionFigure />
        <EdrGateSimulator />
        <BitemporalScrubber />
        <ScopeWaiverExplorer />
        <PipelineScene />
        <TimelineScene />
        <ScopeScene />
        <HookScene />
        <TerminalScene />
      </div>,
    );
    expect(reported(await axe.run(document, RULES))).toEqual([]);
  });
});
