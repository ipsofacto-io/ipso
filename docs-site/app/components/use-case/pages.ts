import { USE_CASE_ID, USE_CASE_TITLE, useCaseMarkdown, type UseCase } from "./model.ts";

export interface PageCase {
  useCase: UseCase;
  /** Says whose text follows, where the page is a copy of a published format. */
  note?: string;
  /** The heading of the text that follows the case. */
  lookup: string;
}

export const LOOKUP_ID = "lookup";

const note = "The shop and the people are an example from this site. They aren't part of the EDR specification.";

/** Cases of the reference pages whose text is copied or generated, by URL. The other pages hold their own. */
export const pageCases: Record<string, PageCase> = {
  "/reference/edr/v1.2": {
    note,
    lookup: "The specification",
    useCase: {
      situation: "James decides that services stay on a runtime version that its vendor still patches. The vendor says so in a sentence on its support page.",
      problem: "The day that sentence changes, the decision rests on nothing. A probe in EDR 1.1 can compare a value in JSON, but it can't read a sentence.",
      solution: "EDR 1.2 adds a probe with `kind: prompt`. It names the page, and a model judges whether the page still supports the statement.",
      steps: [
        "Read [which fields a prompt probe takes](/reference/edr/v1.2#416-premises), and which it refuses.",
        "Start from the [minimal document](/reference/edr/v1.2#5-minimal-12-document), which has one.",
        "Run `ipso check` to validate the file. `ipso premise check` skips prompt probes, so a control plane has to evaluate them.",
      ],
    },
  },
  "/reference/edr/v1.1": {
    note,
    lookup: "The specification",
    useCase: {
      situation: "Sarah shows an auditor that the firewall follows a decision. The auditor asks when that was last checked. It was eleven months ago.",
      problem: "The record says `verified`, and nothing in it says that an old result stops counting.",
      solution: "EDR 1.1 adds `max_age_days` to a check. After that many days, tools report its result as stale.",
      steps: [
        "Read [the fields of a check](/reference/edr/v1.1#411-checks).",
        "Add `max_age_days: 30` to the check of the firewall.",
        "Validate the file with a tool that knows 1.1 or later. A 1.0 validator rejects the field.",
      ],
    },
  },
  "/reference/edr/v1.0": {
    note,
    lookup: "The specification",
    useCase: {
      situation: "Kate writes a small tool that lists every decision with its owner. It has to validate the files first.",
      problem: "Kate built the last one on a draft of the format, and the next draft broke it.",
      solution: "EDR 1.0 is stable. Its schema doesn't change, and later 1.x versions only add to it.",
      steps: [
        "Read [the frontmatter fields](/reference/edr/v1.0#4-frontmatter-fields).",
        "Load the 1.0 [schema](/reference/edr/schemas) and add the rules that a schema can't express, as [section 3](/reference/edr/v1.0#3-validation) says.",
        "If your records use model checks, `max_age_days` or prompt probes, take 1.1 or 1.2 instead.",
      ],
    },
  },
  "/reference/edr/v0.2": {
    note,
    lookup: "The specification",
    useCase: {
      situation: "James finds decisions in an archived repository that were written while the format was a draft.",
      problem: "They say `edr: 1`, like the records of today, so James can't tell which rules they follow or whether they still count.",
      solution: "The text of the draft stays published. A file that's valid here is also valid at 1.0 and later.",
      steps: [
        "Look up a field that you don't know in [section 4](/reference/edr/v0.2#4-frontmatter-fields).",
        "Copy the files into `docs/decisions` and run `ipso check`. They need no edit.",
        "Write new records with [the current version](/reference/edr/v1.2).",
      ],
    },
  },
  "/reference/edr/migrating": {
    note,
    lookup: "The migration guide",
    useCase: {
      situation: "Kate has a folder with forty decisions from the time of the draft. Today a new one with `max_age_days` fails in CI.",
      problem: "Kate thinks that all forty have to be rewritten for the new version, and puts it off.",
      solution: "The old files stay as they are. Only the tool that validates them has to change.",
      steps: [
        "Confirm that [your files need no edit](/reference/edr/migrating#writing-edr-files).",
        "Find the version that your validator knows, and follow [the steps for it](/reference/edr/migrating#implementing-a-validator-or-a-consumer).",
        "Go on to [1.1.0](/reference/edr/migrating#moving-to-110) and [1.2.0](/reference/edr/migrating#moving-to-120), then validate the whole folder again.",
      ],
    },
  },
  "/reference/edr/schemas": {
    note,
    lookup: "The schema files",
    useCase: {
      situation: "Tom writes a decision and forgets the `owner`. CI says so ten minutes later, when Tom is already doing something else.",
      problem: "The editor could have shown it at once, but it doesn't know which fields a decision needs.",
      solution: "Kate gives the team's editor plugin the JSON Schema of the format.",
      steps: [
        "Choose the newest version that your records use.",
        "Let the plugin read the YAML at the top of the file, with dates as text, and validate that against the schema.",
        "Keep `ipso check` in CI. It also checks the headings and the rules that a schema can't express.",
      ],
    },
  },
  "/reference/edr/examples/tls-on-public-ingress": {
    note,
    lookup: "The record",
    useCase: {
      situation: "Tom opens port 80 on the shop's public address, so old links keep working. James reviews the change.",
      problem: "Over plain HTTP, session cookies can be read on the way. The team never automated a check for this, so everything depends on what James remembers.",
      solution: "This record says what's allowed on port 80: a redirect. It also shows how to write a decision that a person checks.",
      steps: [
        "Copy it into `docs/decisions`, and change the owner, the scope and the dates.",
        "Keep `checks: []` and say under Verification what the reviewer looks at.",
        "Run `ipso check`. When you have a rule, add it to `checks`.",
      ],
    },
  },
  "/reference/edr/examples/public-read-buckets": {
    note,
    lookup: "The record",
    useCase: {
      situation: "Tom wants to make a bucket public, so the help pages don't need a CDN. The team said no to the same idea in April.",
      problem: "It said no in a meeting. Nothing is written down, so the question comes back every few months and takes the same hour.",
      solution: "This record keeps a rejected proposal together with the reason.",
      steps: [
        "Copy it into `docs/decisions`, and change the owner, the scope and the dates.",
        "Leave `status: rejected` and write the reason under Decision.",
        "Run `ipso check`. A rejected record isn't in force, so it has no checks to compile.",
      ],
    },
  },
  "/reference/edr/examples/import-boundaries": {
    note,
    lookup: "The record",
    useCase: {
      situation: "James wants services to stop importing each other's internal Python modules. There are thirty such imports today.",
      problem: "A check that blocks would stop everyone on the first day. Without a check there'd be forty by the end of the year.",
      solution: "This record warns first. The team fixes the old imports and sees every new one.",
      steps: [
        "Copy it into `docs/decisions`, and change the owner, the scope and the dates.",
        "Write the contract in `.importlinter` and keep `mode: warn`.",
        "When no warnings are left, change the mode to `block`.",
      ],
    },
  },
  "/reference/api": {
    lookup: "The operations",
    useCase: {
      situation: "Every Monday Kate opens the web app, copies the failing decisions to a table and posts it in the team's chat.",
      problem: "It takes half an hour, and in the week that Kate is on holiday nobody does it.",
      solution: "The same data is available over HTTP, so a small script can post it.",
      steps: [
        "Find the operation below. For this table it's [the health of all decisions](/reference/api/list_decisions_health).",
        "Open its page and read which role it needs. A script that only reads needs no more than `viewer`.",
        "Put your token in `IPSO_TOKEN`, then try the `curl` line before you write the script.",
      ],
    },
  },
};

/** The table of contents entries of a case kept here. */
export function caseToc(url: string): { title: string; url: string; depth: number }[] {
  const entry = pageCases[url];
  if (!entry) return [];
  return [
    { title: USE_CASE_TITLE, url: `#${USE_CASE_ID}`, depth: 2 },
    { title: entry.lookup, url: `#${LOOKUP_ID}`, depth: 2 },
  ];
}

/** The same opening for the Markdown version of a page. */
export function pageCaseMarkdown(url: string): string {
  const entry = pageCases[url];
  if (!entry) return "";
  return `${[useCaseMarkdown(entry.useCase), ...(entry.note ? [entry.note] : []), `## ${entry.lookup}`].join("\n\n")}\n\n`;
}
