import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const root = join(process.cwd(), "content/docs");

const tutorial = ["Context", "What you will do", "Before you start", "Steps", "Check the result", "Next"];
const howTo = ["Context", "Problem", "Before you start", "Solution", "Check the result", "Limits", "Next"];
const explanation = ["Context", "Problem", "Proposed solution", "How it works", "Limits", "Next"];

const licenseHeadings = new Set(["Abbreviation", "Notice", "Terms and Conditions", "Grant of Future License", "License"]);

function pages(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...pages(full));
    else if (entry.endsWith(".mdx") && entry !== "index.mdx") out.push(full);
  }
  return out;
}

function headings(source: string): string[] {
  const found: string[] = [];
  let fence = false;
  for (const line of source.split("\n")) {
    if (line.startsWith("```")) {
      fence = !fence;
      continue;
    }
    if (fence || !line.startsWith("## ")) continue;
    const title = line.slice(3).trim();
    if (!licenseHeadings.has(title)) found.push(title);
  }
  return found;
}

function expectChapters(files: string[], required: string[]) {
  const problems = files.flatMap((file) => {
    const present = headings(readFileSync(file, "utf8")).filter((title) => required.includes(title));
    return present.join("\n") === required.join("\n") ? [] : [`${relative(root, file)}: ${present.join(" | ")}`];
  });
  expect(problems).toEqual([]);
}

describe("guide chapters", () => {
  it("gives every tutorial its chapter list", () => {
    expectChapters(pages(join(root, "tutorials")), tutorial);
  });

  it("gives every how-to its chapter list", () => {
    expectChapters(pages(join(root, "how-to")), howTo);
  });

  it("gives every explanation its chapter list", () => {
    expectChapters(pages(join(root, "explanation")), explanation);
  });
});
