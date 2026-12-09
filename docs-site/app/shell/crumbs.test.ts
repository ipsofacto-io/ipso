import { describe, expect, it } from "vitest";

import { crumbHrefs } from "./DocsShell";

describe("breadcrumbs", () => {
  it("links only segments that have a page", () => {
    const pages = new Set(["/how-to", "/reference", "/how-to/cli/hooks"]);
    const crumbs = crumbHrefs("/how-to/cli/hooks", pages);
    expect(crumbs.map((crumb) => crumb.linked)).toEqual([true, false, false]);
    expect(crumbs[1]?.href).toBe("/how-to/cli");
    expect(crumbs[2]?.linked).toBe(false);
  });
});
