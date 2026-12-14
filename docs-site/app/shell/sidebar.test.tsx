import { render, screen, within } from "@testing-library/react";
import type { Root } from "fumadocs-core/page-tree";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";

import { DocsShell } from "./DocsShell";

const tree: Root = {
  name: "Docs",
  children: [
    { type: "page", name: "ipso docs", url: "/" },
    {
      type: "folder",
      name: "Reference",
      defaultOpen: true,
      index: { type: "page", name: "Reference", url: "/reference" },
      children: [
        {
          type: "folder",
          name: "CLI reference",
          defaultOpen: false,
          children: [{ type: "page", name: "SARIF output", url: "/reference/cli/sarif" }],
        },
        {
          type: "folder",
          name: "EDR specification",
          defaultOpen: false,
          children: [
            {
              type: "folder",
              name: "Examples",
              defaultOpen: false,
              children: [{ type: "page", name: "Public-read buckets", url: "/reference/edr/examples/public-read-buckets" }],
            },
          ],
        },
      ],
    },
  ],
};

function renderAt(url: string, title: string) {
  const router = createMemoryRouter([
    {
      path: "*",
      element: (
        <DocsShell title={title} url={url} tree={tree}>
          <p>Body.</p>
        </DocsShell>
      ),
    },
  ]);
  return render(<RouterProvider router={router} />);
}

function folder(name: string): HTMLDetailsElement {
  const sidebar = screen.getByRole("navigation", { name: "Sections" });
  const summary = within(sidebar)
    .getAllByText(name)
    .find((node) => node.closest("summary"));
  const details = summary?.closest("details");
  if (!details) throw new Error(`no folder ${name}`);
  return details;
}

describe("the sidebar tree", () => {
  it("opens the branch that holds the current page and keeps other nested folders closed", () => {
    renderAt("/reference/edr/examples/public-read-buckets", "Public-read buckets");
    expect(folder("Reference").open).toBe(true);
    expect(folder("EDR specification").open).toBe(true);
    expect(folder("Examples").open).toBe(true);
    expect(folder("CLI reference").open).toBe(false);
  });

  it("marks every folder on the path to the current page", () => {
    renderAt("/reference/edr/examples/public-read-buckets", "Public-read buckets");
    expect(folder("EDR specification").querySelector(":scope > summary")).toHaveAttribute("data-active");
    expect(folder("CLI reference").querySelector(":scope > summary")).not.toHaveAttribute("data-active");
  });

  it("labels folder index pages as the overview instead of repeating the folder name", () => {
    renderAt("/reference", "Reference");
    const sidebar = screen.getByRole("navigation", { name: "Sections" });
    expect(within(sidebar).getByRole("link", { name: "Overview", current: "page" })).toHaveAttribute("href", "/reference");
    expect(within(sidebar).queryByRole("link", { name: "Reference" })).toBeNull();
  });

  it("shows the sidebar titles in the breadcrumb", () => {
    renderAt("/reference/edr/examples/public-read-buckets", "Public-read buckets");
    const crumbs = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
    expect(crumbs.getByRole("link", { name: "Reference" })).toHaveAttribute("href", "/reference");
    expect(crumbs.getByText("EDR specification")).toBeInTheDocument();
    expect(crumbs.getByText("Public-read buckets")).toHaveAttribute("aria-current", "page");
  });
});
