import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docsRoot = join(root, "content", "docs");

const markdownLinkPattern = /\[[^\]]+\]\((https:\/\/github\.com\/ipsofacto-io\/examples[^)\s]*)\)/g;
const validExampleUrlPattern = /^https:\/\/github\.com\/ipsofacto-io\/examples\/(tree|blob)\/main\/([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*)$/;

function walkMdx(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walkMdx(full));
    } else if (entry.endsWith(".mdx")) {
      files.push(full);
    }
  }
  return files.sort();
}

function stripCodeFences(markdown: string): string {
  return markdown.replace(/^```[\s\S]*?^```/gm, "");
}

function findExamplesRepo(): string | null {
  const configured = process.env.IPSO_EXAMPLES_DIR;
  if (configured) {
    if (!existsSync(configured)) {
      throw new Error(`IPSO_EXAMPLES_DIR does not exist: ${configured}`);
    }
    return resolve(configured);
  }

  const candidates = [
    resolve(root, "..", "..", "examples"),
    resolve(root, "..", "..", "..", "examples"),
  ];

  for (const candidate of candidates) {
    if (existsSync(join(candidate, ".git")) || existsSync(join(candidate, "README.md"))) {
      return candidate;
    }
  }
  return null;
}

function resolveGitRef(examplesRepo: string): string | null {
  if (!existsSync(join(examplesRepo, ".git"))) {
    return null;
  }
  for (const ref of ["origin/main", "HEAD"]) {
    try {
      execFileSync("git", ["-C", examplesRepo, "rev-parse", "--verify", "--quiet", ref], {
        stdio: "ignore",
      });
      return ref;
    } catch {
      // Try next candidate ref.
    }
  }
  return null;
}

function gitObjectType(examplesRepo: string, ref: string, targetPath: string): string | null {
  try {
    return execFileSync("git", ["-C", examplesRepo, "cat-file", "-t", `${ref}:${targetPath}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

describe("docs-site example links", () => {
  it("links every ipsofacto-io/examples reference to a valid GitHub folder or file", () => {
    const mdxFiles = walkMdx(docsRoot);
    expect(mdxFiles.length).toBeGreaterThan(0);

    const examplesRepo = findExamplesRepo();
    const examplesRef = examplesRepo ? resolveGitRef(examplesRepo) : null;
    const problems: string[] = [];
    const linkedTargets = new Set<string>();

    for (const file of mdxFiles) {
      const rel = relative(root, file);
      const prose = stripCodeFences(readFileSync(file, "utf8"));

      let match: RegExpExecArray | null;
      markdownLinkPattern.lastIndex = 0;
      while ((match = markdownLinkPattern.exec(prose)) !== null) {
        const url = match[1];
        const parsed = validExampleUrlPattern.exec(url);
        if (!parsed) {
          problems.push(`${rel}: example link must target a specific folder or file on main, got ${url}`);
          continue;
        }
        const [, kind, targetPath] = parsed;
        if (targetPath.split("/").some((segment) => segment === "." || segment === "..")) {
          problems.push(`${rel}: invalid target path in ${url}`);
          continue;
        }
        linkedTargets.add(targetPath);

        if (examplesRepo) {
          if (examplesRef) {
            const objType = gitObjectType(examplesRepo, examplesRef, targetPath);
            if (!objType) {
              problems.push(`${rel}: target does not exist in examples@${examplesRef}: ${url}`);
            } else if (kind === "tree" && objType !== "tree") {
              problems.push(`${rel}: tree link does not point to a directory in examples@${examplesRef}: ${url}`);
            } else if (kind === "blob" && objType !== "blob") {
              problems.push(`${rel}: blob link does not point to a file in examples@${examplesRef}: ${url}`);
            }
          } else {
            const onDisk = resolve(examplesRepo, targetPath);
            if (!onDisk.startsWith(`${examplesRepo}/`)) {
              problems.push(`${rel}: target escapes examples repo: ${url}`);
              continue;
            }
            if (!existsSync(onDisk)) {
              problems.push(`${rel}: target does not exist in examples repo: ${url}`);
              continue;
            }
            const stats = statSync(onDisk);
            if (kind === "tree" && !stats.isDirectory()) {
              problems.push(`${rel}: tree link does not point to a directory: ${url}`);
            }
            if (kind === "blob" && !stats.isFile()) {
              problems.push(`${rel}: blob link does not point to a file: ${url}`);
            }
          }
        }
      }

      const withoutValidLinks = prose.replace(markdownLinkPattern, "");
      if (withoutValidLinks.includes("ipsofacto-io/examples")) {
        problems.push(`${rel}: contains an unlinked mention of ipsofacto-io/examples`);
      }
    }

    expect(problems).toEqual([]);
    for (const canonical of ["typescript", "jvm", "terraform", "kubernetes"]) {
      expect(linkedTargets.has(canonical), `expected docs-site to link to canonical folder ${canonical}`).toBe(true);
    }
  });
});
