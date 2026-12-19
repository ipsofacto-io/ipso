import { fireEvent, render, screen, within } from "@testing-library/react";
import type { Root } from "fumadocs-core/page-tree";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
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
        { type: "page", name: "Control plane API", url: "/reference/api" },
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

function shellAt(url: string, title: string) {
  return (
    <DocsShell title={title} url={url} tree={tree}>
      <p>Body.</p>
    </DocsShell>
  );
}

function renderAt(url: string, title: string) {
  const router = createMemoryRouter([{ path: "*", element: shellAt(url, title) }]);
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

  it("reopens a section the reader collapsed when the next page is inside it", () => {
    const view = render(<MemoryRouter>{shellAt("/reference/cli/sarif", "SARIF output")}</MemoryRouter>);
    const reference = folder("Reference");
    reference.open = false;
    view.rerender(<MemoryRouter>{shellAt("/reference/edr/examples/public-read-buckets", "Public-read buckets")}</MemoryRouter>);
    expect(folder("Reference")).toBe(reference);
    expect(reference.open).toBe(true);
  });

  it("marks the nearest tree page on a generated page that is not in the tree", () => {
    renderAt("/reference/api/list-decisions", "List decisions");
    const sidebar = screen.getByRole("navigation", { name: "Sections" });
    expect(within(sidebar).getByRole("link", { name: "Control plane API" })).toHaveAttribute("aria-current", "true");
    expect(folder("Reference").querySelector(":scope > summary")).toHaveAttribute("data-active");
  });

  it("scrolls the current page into the drawer when the menu opens", () => {
    renderAt("/reference/edr/examples/public-read-buckets", "Public-read buckets");
    const nav = screen.getByRole("navigation", { name: "Sections" });
    const link = within(nav).getByRole("link", { current: "page" });
    Object.defineProperty(nav, "clientHeight", { configurable: true, value: 300 });
    Object.defineProperty(link, "offsetTop", { configurable: true, value: 900 });
    nav.scrollTop = 0;
    fireEvent.click(screen.getByRole("checkbox", { name: "Menu" }));
    expect(nav.scrollTop).toBe(800);
  });

  it("adds page crumbs between the tree trail and the title", () => {
    const router = createMemoryRouter([
      {
        path: "*",
        element: (
          <DocsShell title="List decisions" url="/reference/api/list_decisions" tree={tree} crumbs={[{ label: "Registry", href: "/reference/api#registry" }]}>
            <p>Body.</p>
          </DocsShell>
        ),
      },
    ]);
    render(<RouterProvider router={router} />);
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Docs", "Reference", "Control plane API", "Registry", "List decisions"]);
    expect(within(crumbs).getByRole("link", { name: "Registry" })).toHaveAttribute("href", "/reference/api#registry");
  });

  it("shows the sidebar titles in the breadcrumb", () => {
    renderAt("/reference/edr/examples/public-read-buckets", "Public-read buckets");
    const crumbs = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
    expect(crumbs.getByRole("link", { name: "Reference" })).toHaveAttribute("href", "/reference");
    expect(crumbs.getByText("EDR specification")).toBeInTheDocument();
    expect(crumbs.getByText("Public-read buckets")).toHaveAttribute("aria-current", "page");
  });
});
