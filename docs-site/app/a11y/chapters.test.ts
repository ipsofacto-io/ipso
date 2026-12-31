import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { USE_CASE_TITLE, type UseCase } from "../components/use-case/model";
import { pageCases } from "../components/use-case/pages";
import contentIndex from "../generated/content-index.json";
import reference from "../generated/openapi.json";
import { operationCases } from "../openapi/operation-cases";

const root = join(process.cwd(), "content/docs");

const tutorial = ["Context", "Problem", "What you will do", "Before you start", "Steps", "Check the result", "Next"];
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

/** The people of the online shop that every page follows. */
const cast = /\b(Tom|Emma|Kate|Sarah|James)\b/;

function chapter(source: string, title: string): string {
  return source.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? "";
}

function urlOf(file: string): string {
  return `/${relative(root, file).replace(/\.mdx$/, "")}`;
}

function read(file: string): string {
  return readFileSync(file, "utf8");
}

const guides = ["tutorials", "how-to", "explanation"].flatMap((dir) => pages(join(root, dir)));
const lookups = pages(join(root, "reference"));

function caseProblems(cases: Record<string, UseCase>): string[] {
  const known = new Set(contentIndex.pages.map((page) => page.url));
  return Object.entries(cases).flatMap(([id, { situation, problem, solution, steps }]) => {
    const text = [situation, problem, solution, ...steps].join(" ");
    const links = [...text.matchAll(/\]\(([^)#]+)[^)]*\)/g)].map((match) => match[1]!);
    return [
      ...(cast.test(text) ? [] : [`${id}: names nobody`]),
      ...(text.replace(/\]\([^)]*\)/g, "]").split(/\s+/).length <= 120 ? [] : [`${id}: too long`]),
      ...links.filter((url) => !known.has(url)).map((url) => `${id}: no page ${url}`),
    ];
  });
}

describe("use cases", () => {
  it("names a person in the first chapter of every guide", () => {
    expect(guides.filter((file) => !cast.test(chapter(read(file), "Context"))).map(urlOf)).toEqual([]);
  });

  it("carries the person into the solution or the steps", () => {
    const dropped = guides.filter((file) => !["Solution", "Steps", "How it works"].some((title) => cast.test(chapter(read(file), title))));
    expect(dropped.map(urlOf)).toEqual([]);
  });

  it("opens every reference page with a case", () => {
    const without = lookups.filter((file) => {
      if (pageCases[urlOf(file)]) return false;
      const source = read(file);
      return headings(source)[0] !== USE_CASE_TITLE || !cast.test(chapter(source, USE_CASE_TITLE));
    });
    expect(without.map(urlOf)).toEqual([]);
  });

  it("keeps the cases outside the page text short, with links that exist", () => {
    expect(caseProblems(Object.fromEntries(Object.entries(pageCases).map(([url, entry]) => [url, entry.useCase])))).toEqual([]);
    expect(caseProblems(operationCases)).toEqual([]);
  });

  it("has a case for every API operation and no other", () => {
    expect(Object.keys(operationCases).sort()).toEqual(reference.operations.map((operation) => operation.operationId).sort());
  });

  it("uses the same people everywhere", () => {
    const former = /\b(Ravi|Mei|Ines|Nadia|Oskar|Ada)\b/;
    expect(contentIndex.pages.filter((page) => former.test(page.markdown)).map((page) => page.url)).toEqual([]);
  });
});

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
