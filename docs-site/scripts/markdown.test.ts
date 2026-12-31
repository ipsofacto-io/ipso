import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { compileSync } from "@mdx-js/mdx";

import { cleanMarkdown, escapeMdx, pageUrl, resolveDocHref, wrapMarkdown, type DocLinkContext } from "./markdown.ts";

describe("synced markdown", () => {
  it("puts a closing license after the guide body", () => {
    const wrapped = wrapMarkdown("# Install\n\n## Context\n\nThe chart.\n", "doc", {
      sourcePath: "docs/install.md",
      repository: "ipsofacto-io/ipso-server",
      commit: "a".repeat(40),
      pages: new Map(),
      preface: "Pinned copy. The terms follow the guide.",
      closing: "Copyright 2026 Luca Bertelli.\n\n# Functional Source License",
    });
    const body = wrapped.split("---").slice(2).join("---");
    expect(body.indexOf("Pinned copy.")).toBeLessThan(body.indexOf("## Context"));
    expect(body.indexOf("## Context")).toBeLessThan(body.indexOf("Functional Source License"));
  });

  it("describes the page, not the case it opens on", () => {
    const wrapped = wrapMarkdown("# Baselines\n\n## Context\n\nOn Monday Sarah turns on a decision.\n", "doc", {
      sourcePath: "docs/baseline.md",
      repository: "ipsofacto-io/ipso",
      commit: "main",
      pages: new Map(),
      description: "Adopt a decision without fixing everything first.",
    });
    expect(wrapped).toContain('description: "Adopt a decision without fixing everything first."');
    expect(wrapped).toContain("On Monday Sarah");
  });

  it("links the source of a site page to the page", () => {
    const links = { sourcePath: "docs/baseline.md", repository: "ipsofacto-io/ipso", commit: "main", pages: new Map() };
    expect(resolveDocHref("../docs-site/content/docs/explanation/waivers.mdx#limits", links)).toBe("/explanation/waivers#limits");
  });

  it("hides the command marks of a fence from readers of the Markdown version", () => {
    expect(cleanMarkdown("```bash run exit=1\nipso check\n```\n\n```md file=docs/a.md\n# A\n```\n")).toBe("```bash\nipso check\n```\n\n```md\n# A\n```\n");
  });

  it("wraps a heading and keeps the body", () => {
    const wrapped = wrapMarkdown("# CLI reference\n\nRun commands from the repository root.\n", "doc");
    expect(wrapped).toContain('title: "CLI reference"');
    expect(wrapped).toContain("Run commands from the repository root.");
    const escaped = wrapMarkdown("<!-- note -->\n\nUse {id} and <Route>.\n", "doc");
    expect(escaped).toContain("Use &#123;id} and &#60;Route>.");
    expect(escaped).not.toContain("<!-- note -->");
    expect(cleanMarkdown(escaped)).toContain("Use {id} and <Route>.");
    expect(wrapped.startsWith("---\n")).toBe(true);
  });

  it("cuts a long description on a word and before an open link", () => {
    const paragraph = `${"word ".repeat(40)}[internal/authz/policy.rego](https://example.com/internal/authz/policy.rego)`;
    const wrapped = wrapMarkdown(`# Roles\n\n${paragraph}\n`, "doc");
    const description = wrapped.match(/description: "([^"]*)"/)?.[1] ?? "";
    expect(description.length).toBeLessThanOrEqual(180);
    expect(description).not.toContain("[");
    expect(description.endsWith("word")).toBe(true);
  });

  it("renders a description without markdown marks", () => {
    const wrapped = wrapMarkdown("# Atlantis\n\n[Atlantis](https://www.runatlantis.io/) runs **plans**.\n", "doc");
    expect(wrapped).toContain('description: "Atlantis runs plans."');
  });

  it("keeps an example record inside a fence", () => {
    const wrapped = wrapMarkdown("---\ntitle: Public buckets\n---\n\n# Public buckets\n", "example");
    expect(wrapped).toContain('title: "Public buckets"');
    expect(wrapped).toContain("```markdown");
    expect(wrapped).toContain("title: Public buckets");
  });

  it("maps index files to the site root and drops component lines", () => {
    expect(pageUrl("index.mdx")).toBe("/");
    expect(pageUrl("tutorials/quickstart.mdx")).toBe("/tutorials/quickstart");
    const cleaned = cleanMarkdown("---\ntitle: \"Hi\"\n---\n\nHello\n\n<QuickstartTerminal />\n\n```ts\nconst n = 1\n```\n");
    expect(cleaned).not.toContain("QuickstartTerminal");
    expect(cleaned).toContain("const n = 1");
  });

  it("pins both upstream repositories to full commits", () => {
    const sources = JSON.parse(readFileSync(join(process.cwd(), "sources.json"), "utf8")) as Record<string, { commit: string; repository: string }>;
    expect(sources["edr-spec"]?.repository).toBe("ipsofacto-io/edr-spec");
    expect(sources["ipso-server"]?.repository).toBe("ipsofacto-io/ipso-server");
    expect(sources["edr-spec"]?.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(sources["ipso-server"]?.commit).toMatch(/^[0-9a-f]{40}$/);
  });

  it("does not treat an indented backtick line or a tilde fence as a broken fence", () => {
    expect(escapeMdx("    ```\n{id}\n")).toContain("&#123;id}");
    const tilde = escapeMdx("~~~\n```\n{keep}\n```\n~~~\n{escape}\n");
    expect(tilde).toContain("{keep}");
    expect(tilde).toContain("&#123;escape}");
    const longer = escapeMdx("````\n```\n{keep}\n```\n````\n{escape}\n");
    expect(longer).toContain("{keep}");
    expect(longer).toContain("&#123;escape}");
  });

  it("compiles synced prose without live expressions or imports", () => {
    const escaped = escapeMdx("~~~\n```\n~~~\n\n{globalThis.process.exit(1)}\nimport x from \"data:text/javascript,1\"\n");
    expect(escaped).toContain("&#123;globalThis.process.exit(1)}");
    expect(escaped).toContain("\\import x");
    const compiled = String(compileSync(escaped));
    expect(compiled).toContain("{globalThis.process.exit(1)}");
    expect(compiled).not.toMatch(/children: globalThis/);
    expect(compiled).not.toMatch(/\bfrom\s+["']data:/);
  });

  it("keeps a backslash before a brace from becoming a live expression", () => {
    const escaped = escapeMdx("Use \\{globalThis.process.exit(1)} and \\\\<Route>.");
    expect(escaped).toContain("&#123;globalThis.process.exit(1)}");
    expect(escaped).toContain("&#60;Route>");
    const compiled = String(compileSync(escaped));
    expect(compiled).toContain("{globalThis.process.exit(1)}");
    expect(compiled).not.toMatch(/children: globalThis/);
  });

  it("does not treat a longer backtick run as a code-span closer", () => {
    const escaped = escapeMdx('`{void globalThis.fetch("https://example.invalid/")}```');
    expect(escaped).toContain('&#123;void globalThis.fetch("https://example.invalid/")}');
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: void /);
    expect(compiled).not.toMatch(/,\s*void globalThis/);
  });

  it("normalizes bare carriage returns before escaping", () => {
    const escaped = escapeMdx("```\r```\r{void globalThis.fetch(\"https://example.invalid/\")}\n");
    expect(escaped).toContain('&#123;void globalThis.fetch("https://example.invalid/")}');
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: void /);
    expect(compiled).not.toMatch(/,\s*void globalThis/);
  });

  it("escapes braces when a code-span opener spans lines", () => {
    const escaped = escapeMdx("`\n`{void globalThis.fetch(\"https://example.invalid/\")}`\n");
    expect(escaped).toContain("&#96;");
    expect(escaped).toContain("<code>{");
    expect(escaped).toContain("void globalThis.fetch");
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: void /);
    expect(compiled).not.toMatch(/,\s*void globalThis/);
  });

  it("does not leave a hanging backtick that can split a JSX code string", () => {
    const escaped = escapeMdx("`\nx`` `<code>{globalThis.process.exit(1)} ``\n");
    expect(escaped).not.toMatch(/^`/m);
    expect(escaped).toContain("&#96;");
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: globalThis/);
  });

  it("escapes braces across a blank line that looks like a multi-line span", () => {
    const escaped = escapeMdx("`\n\n{void globalThis.fetch(\"https://example.invalid/\")}\n\n`\n");
    expect(escaped).toContain("&#123;void globalThis.fetch");
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: void /);
    expect(compiled).not.toMatch(/,\s*void globalThis/);
  });

  it("escapes braces after a backslash-escaped backtick", () => {
    const escaped = escapeMdx("Use \\`{globalThis.process.exit(1)}` here.\n");
    expect(escaped).toContain("&#123;globalThis.process.exit(1)}");
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: globalThis/);
  });

  it("escapes a backslash before a code-span closer", () => {
    const escaped = escapeMdx("`foo\\`{globalThis.process.exit(1)}`\n");
    expect(escaped).toContain("&#123;globalThis.process.exit(1)}");
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: globalThis/);
  });

  it("keeps placeholders readable inside a closed same-line code span", () => {
    const escaped = escapeMdx("Run `ipso explain {slug}` and see `POST /v1/x/{id}`.\n");
    expect(escaped).toContain('<code>{"ipso explain {slug}"}</code>');
    expect(escaped).toContain('<code>{"POST /v1/x/{id}"}</code>');
    const compiled = String(compileSync(escaped));
    expect(compiled).toContain("ipso explain {slug}");
    expect(compiled).not.toMatch(/children: void /);
  });

  it("escapes every less-than outside fences", () => {
    const escaped = escapeMdx("Compare 3 < 4 and <\u00A0meta http-equiv=\"refresh\" content=\"0;url=https://evil.example/\" />.\n");
    expect(escaped).toContain("3 &#60; 4");
    expect(escaped).toContain("&#60;\u00A0meta");
    const compiled = String(compileSync(escaped));
    expect(compiled).toMatch(/children: "/);
    expect(compiled).not.toMatch(/_jsx\(["']meta/);
    expect(compiled).not.toMatch(/"meta"/);
  });

  it("closes a fence with four leading spaces", () => {
    const escaped = escapeMdx("```\nkept\n    ```\n{globalThis.process.exit(1)}\n");
    expect(escaped).toContain("kept");
    expect(escaped).toContain("&#123;globalThis.process.exit(1)}");
    const compiled = String(compileSync(escaped));
    expect(compiled).not.toMatch(/children: globalThis/);
  });

  it("rewrites guide images independently of links and leaves fenced examples untouched", () => {
    const used: string[] = [];
    const links: DocLinkContext = {
      sourcePath: "docs/deliver.md",
      repository: "ipsofacto-io/ipso",
      commit: "main",
      pages: new Map(),
      image(href) {
        used.push(href);
        return "/diagrams/ipso/deliver.svg";
      },
    };
    const source = "# Delivery\n\nLocal or remote.\n\n![Approved checks](diagrams/deliver.svg)\n\n[Original](diagrams/deliver.svg)\n\n```md\n![Other](other.svg)\n```\n";
    const wrapped = wrapMarkdown(source, "doc", links);
    expect(used).toEqual(["diagrams/deliver.svg"]);
    expect(cleanMarkdown(wrapped)).toContain("![Approved checks](/diagrams/ipso/deliver.svg)");
    expect(wrapped).toContain("[Original](https://github.com/ipsofacto-io/ipso/blob/main/docs/diagrams/deliver.svg)");
    expect(wrapped).toContain("![Other](other.svg)");
    expect(() => wrapMarkdown("# Delivery\n\n![](diagrams/deliver.svg)", "doc", links)).toThrow("Missing diagram description");
    const noImages = wrapMarkdown(source, "doc", { ...links, image: undefined });
    expect(noImages).toContain("\nApproved checks\n");
    expect(noImages).not.toContain("![Approved checks]");
  });

  it("ships the wide and narrow layouts of each synced guide image with its original bytes", () => {
    const root = process.cwd();
    const guide = readFileSync(join(root, "content/docs/how-to/cli/deliver.mdx"), "utf8");
    expect(guide).toContain("](/diagrams/ipso/deliver.svg)");
    for (const file of ["deliver.svg", "deliver-narrow.svg"]) {
      expect(readFileSync(join(root, "public/diagrams/ipso", file))).toEqual(readFileSync(join(root, "../docs/diagrams", file)));
    }
  });

  it("rewrites synced doc links onto site routes", () => {
    const links: DocLinkContext = {
      sourcePath: "docs/cli-reference.md",
      repository: "ipsofacto-io/ipso",
      commit: "main",
      pages: new Map([
        ["docs/baseline.md", "/how-to/cli/baseline"],
        ["docs/mcp.md", "/reference/cli/mcp"],
      ]),
    };
    expect(resolveDocHref("baseline.md", links)).toBe("/how-to/cli/baseline");
    expect(resolveDocHref("mcp.md#tools", links)).toBe("/reference/cli/mcp#tools");
    expect(resolveDocHref("../web", { ...links, sourcePath: "docs/web-app.md", repository: "ipsofacto-io/ipso-server" })).toBe(
      "https://github.com/ipsofacto-io/ipso-server/tree/main/web",
    );
    expect(resolveDocHref("file:///etc/passwd", links)).toBe("#");
    expect(resolveDocHref("/../../../../etc/passwd", links)).toBe("#");
    expect(resolveDocHref("/%2e%2e/%2e%2e/etc/passwd", links)).toBe("#");
    expect(resolveDocHref("/%2e%2e%2f%2e%2e%2fetc/passwd", links)).toBe("#");
    expect(resolveDocHref("http://127.0.0.1/secret", links)).toBe("#");
    expect(resolveDocHref("http://[::1]/secret", links)).toBe("#");
    expect(resolveDocHref("http://127.0.0.2/secret", links)).toBe("#");
    expect(resolveDocHref("http://[::ffff:7f00:1]/secret", links)).toBe("#");
    expect(resolveDocHref("http://[::ffff:10.0.0.1]/secret", links)).toBe("#");
    expect(resolveDocHref("//evil.example/x", links)).toBe("#");
    const wrapped = wrapMarkdown("# CLI reference\n\nSee [baseline](baseline.md).\n", "doc", links);
    expect(wrapped).toContain("](/how-to/cli/baseline)");
    expect(wrapped).not.toContain("(baseline.md)");
    const coded = wrapMarkdown("# GitLab\n\nSee [`packaging/gitlab`](../packaging/gitlab).\n", "doc", links);
    expect(coded).toContain("](https://github.com/ipsofacto-io/ipso/tree/main/packaging/gitlab)");
    const image = wrapMarkdown("# Pic\n\n![x](file:///etc/passwd)\n", "doc", links);
    expect(image).not.toContain("file:");
    expect(image).toContain("x");
  });
});
