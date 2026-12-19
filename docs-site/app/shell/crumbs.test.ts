import type { Root } from "fumadocs-core/page-tree";
import { describe, expect, it } from "vitest";

import { crumbTrail } from "./DocsShell";

const tree: Root = {
  name: "Docs",
  children: [
    { type: "page", name: "ipso docs", url: "/" },
    {
      type: "folder",
      name: "How-to guides",
      index: { type: "page", name: "How-to guides", url: "/how-to" },
      children: [
        {
          type: "folder",
          name: "CLI guides",
          children: [{ type: "page", name: "Agent hooks", url: "/how-to/cli/hooks" }],
        },
      ],
    },
    {
      type: "folder",
      name: "Reference",
      index: { type: "page", name: "Reference", url: "/reference" },
      children: [{ type: "page", name: "Control plane API", url: "/reference/api" }],
    },
  ],
};

describe("breadcrumbs", () => {
  it("names each level by its sidebar title and links only levels that have a page", () => {
    expect(crumbTrail(tree, "/how-to/cli/hooks")).toEqual([{ label: "How-to guides", href: "/how-to" }, { label: "CLI guides" }]);
  });

  it("gives a folder overview only its ancestors", () => {
    expect(crumbTrail(tree, "/how-to")).toEqual([]);
  });

  it("falls back to the nearest page in the tree for generated pages", () => {
    expect(crumbTrail(tree, "/reference/api/list-decisions")).toEqual([
      { label: "Reference", href: "/reference" },
      { label: "Control plane API", href: "/reference/api" },
    ]);
  });

  it("has no trail on the home page", () => {
    expect(crumbTrail(tree, "/")).toEqual([]);
  });
});
