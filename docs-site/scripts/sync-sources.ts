import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { wrapMarkdown, type DocLinkContext } from "./markdown.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

interface Pin {
  repository: string;
  commit: string;
}

interface Sources {
  "edr-spec": Pin;
  "ipso-server": Pin;
}

interface PlannedFile {
  path: string;
  bytes: Buffer;
}

interface Copy {
  repo: "ipso" | "edr-spec" | "ipso-server";
  from: string;
  to: string;
  mode: "doc" | "example" | "raw";
  /** What the page is for, in search results and link previews. */
  description?: string;
  diagram?: string;
}

const copies: Copy[] = [
  { repo: "ipso", from: "docs/hooks.md", to: "content/docs/how-to/cli/hooks.mdx", mode: "doc", description: "Check an agent's edit before it's saved, and know which agents can be stopped: Claude Code, Codex, Copilot, Cursor and Kiro." },
  { repo: "ipso", from: "docs/platforms.md", to: "content/docs/how-to/cli/platforms.mdx", mode: "doc", description: "Stop a Terraform or OpenTofu run on Spacelift, env0 or Scalr when its plan breaks a decision. The check runs on the platform's own worker." },
  { repo: "ipso", from: "docs/rules-files.md", to: "content/docs/how-to/cli/rules-files.mdx", mode: "doc", description: "Write the decisions in force into the files that AI coding agents read, and find out when those files are out of date." },
  { repo: "ipso", from: "docs/github-action.md", to: "content/docs/how-to/cli/github-action.mdx", mode: "doc", description: "Run one ipso check in a GitHub Actions job and keep its findings, also when the check fails." },
  { repo: "ipso", from: "docs/gitlab.md", to: "content/docs/how-to/cli/gitlab.mdx", mode: "doc", description: "Run one ipso check in a GitLab job and show the findings on the merge request." },
  { repo: "ipso", from: "docs/azure-pipelines.md", to: "content/docs/how-to/cli/azure-pipelines.mdx", mode: "doc", description: "Run one ipso check in Azure Pipelines and publish the report, also when the check fails." },
  { repo: "ipso", from: "docs/atlantis.md", to: "content/docs/how-to/cli/atlantis.mdx", mode: "doc", description: "Add ipso check plan to the plan stage of Atlantis, so a plan that breaks a blocking decision can't be applied from a comment." },
  { repo: "ipso", from: "docs/kubernetes.md", to: "content/docs/how-to/cli/kubernetes.mdx", mode: "doc", description: "Render a Helm chart or a Kustomize overlay without a cluster and check the manifests with Kyverno or Gatekeeper." },
  { repo: "ipso", from: "docs/baseline.md", to: "content/docs/how-to/cli/baseline.mdx", mode: "doc", description: "Adopt a decision without fixing every existing violation first. Old violations are waived and counted, and new ones still fail." },
  { repo: "ipso", from: "docs/adapters.md", to: "content/docs/how-to/cli/adapters.mdx", mode: "doc", description: "Check Pulumi previews, CloudFormation and CDK templates, and Bicep or ARM templates against your decisions, like a Terraform plan." },
  { repo: "ipso", from: "docs/templates.md", to: "content/docs/how-to/cli/templates.mdx", mode: "doc", description: "Built-in rules for Terraform and OpenTofu plans on AWS and Azure. Name one in a decision instead of writing Rego." },
  { repo: "ipso", from: "docs/eslint-rules.md", to: "content/docs/how-to/cli/eslint-rules.mdx", mode: "doc", description: "Let a decision set an ESLint rule for JavaScript or TypeScript that a comment in the code can't turn off." },
  { repo: "ipso", from: "docs/semgrep-templates.md", to: "content/docs/how-to/cli/semgrep-templates.mdx", mode: "doc", description: "Built-in Semgrep rules for Go, Java, JavaScript, TypeScript and Python. Name one in a decision instead of writing the pattern." },
  { repo: "ipso", from: "docs/archunit-rules.md", to: "content/docs/how-to/cli/archunit-rules.mdx", mode: "doc", description: "Describe the layers of a Java project in JSON and check with ArchUnit that no class crosses them." },
  { repo: "ipso", from: "docs/llm-checks.md", to: "content/docs/how-to/cli/llm-checks.mdx", mode: "doc", description: "Ask a model to judge text that no rule can describe. A rejection counts only if the model quotes words that are in the input." },
  { repo: "ipso", from: "docs/deliver.md", to: "content/docs/how-to/cli/deliver.mdx", mode: "doc", diagram: "deliver", description: "Bring a check that a person accepted in the control plane into the repository, so CI runs it." },
  { repo: "ipso", from: "docs/cli-reference.md", to: "content/docs/reference/cli/cli-reference.mdx", mode: "doc", description: "Every ipso command, with exit codes, compiler rules, pinned engine versions and evidence formats." },
  { repo: "ipso", from: "docs/mcp.md", to: "content/docs/reference/cli/mcp.mdx", mode: "doc", description: "Let an AI coding agent ask which decisions apply and check a patch before it writes. Local, over stdio, with no login." },
  { repo: "ipso", from: "docs/sarif.md", to: "content/docs/reference/cli/sarif.mdx", mode: "doc", description: "What a SARIF file from ipso contains, what it leaves out and how to upload it to code scanning." },
  { repo: "ipso", from: "docs/security.md", to: "content/docs/reference/cli/security.mdx", mode: "doc", description: "What each ipso command accesses, what stays offline and how each check engine is hardened against untrusted code." },
  { repo: "ipso", from: "docs/telemetry.md", to: "content/docs/reference/cli/telemetry.mdx", mode: "doc", description: "The CLI sends no usage data. What that covers, and the rules that hold if it ever changes." },
  { repo: "ipso-server", from: "docs/install.md", to: "content/docs/how-to/server/install.mdx", mode: "doc", description: "Install the control plane with the Helm chart or the Compose bundle, so one registry answers which decisions apply to every repository." },
  { repo: "ipso-server", from: "docs/local-stack.md", to: "content/docs/how-to/server/local-stack.mdx", mode: "doc", description: "Start the control plane on a laptop with one Compose file, get a token and call the API. For trying it and for development." },
  { repo: "ipso-server", from: "docs/github-app.md", to: "content/docs/how-to/server/github-app.mdx", mode: "doc", diagram: "github-app", description: "Let the ipso GitHub App check the decision files of a pull request before the merge, with no workflow file in the repository." },
  { repo: "ipso-server", from: "docs/hcp-terraform-run-task.md", to: "content/docs/how-to/server/hcp-terraform-run-task.mdx", mode: "doc", diagram: "hcp-run-task", description: "Check every run of an HCP Terraform or Terraform Enterprise workspace against a signed policy bundle, and stop the apply when a decision is broken." },
  { repo: "ipso-server", from: "docs/login.md", to: "content/docs/how-to/server/login.mdx", mode: "doc", description: "Let people sign in to the control plane with Google, Microsoft, GitHub or your own OpenID Connect provider, and invite them with a link." },
  { repo: "ipso-server", from: "docs/architecture.md", to: "content/docs/reference/server/architecture.mdx", mode: "doc", diagram: "control-plane", description: "Which process of the control plane does what: the API, the worker, the GitHub App, the run task and the model gateway." },
  { repo: "ipso-server", from: "docs/roles.md", to: "content/docs/reference/server/roles.mdx", mode: "doc", description: "The seven roles of the control plane, what each one may do, and why a call answers 403." },
  { repo: "ipso-server", from: "docs/tenants.md", to: "content/docs/reference/server/tenants.mdx", mode: "doc", description: "The operator commands that create, export, restore and delete a tenant, and what a deletion covers." },
  { repo: "ipso-server", from: "docs/database.md", to: "content/docs/reference/server/database.mdx", mode: "doc", description: "Prepare PostgreSQL 18 for the control plane, with the two roles, the steps that need a superuser and the migrations." },
  { repo: "ipso-server", from: "docs/audit-log.md", to: "content/docs/reference/server/audit-log.mdx", mode: "doc", description: "How the hash chain of the audit log works, how to read the log and how to check that no entry was changed." },
  { repo: "ipso-server", from: "docs/verdicts.md", to: "content/docs/reference/server/verdicts.mdx", mode: "doc", description: "Send the results of ipso check from CI to the control plane and read them for each repository and decision." },
  { repo: "ipso-server", from: "docs/web-app.md", to: "content/docs/reference/server/web-app.mdx", mode: "doc", description: "The pages of the web app, the actions a person takes there and the role each one needs." },
  { repo: "ipso-server", from: "docs/telemetry.md", to: "content/docs/reference/server/telemetry.mdx", mode: "doc", description: "Send traces and metrics of the control plane over OTLP, and what they never contain." },
  { repo: "ipso-server", from: "docs/evals.md", to: "content/docs/reference/server/evals.mdx", mode: "doc", description: "How ipso measures the models it uses, with the scores of the provider route and of a small local model." },
  { repo: "ipso-server", from: "api/openapi.yaml", to: "content/synced/ipso-server/api/openapi.yaml", mode: "raw" },
  { repo: "edr-spec", from: "spec/edr-v1.2.md", to: "content/docs/reference/edr/v1.2.mdx", mode: "doc" },
  { repo: "edr-spec", from: "spec/edr-v1.1.md", to: "content/docs/reference/edr/v1.1.mdx", mode: "doc" },
  { repo: "edr-spec", from: "spec/edr-v1.0.md", to: "content/docs/reference/edr/v1.0.mdx", mode: "doc" },
  { repo: "edr-spec", from: "spec/edr-v0.2.md", to: "content/docs/reference/edr/v0.2.mdx", mode: "doc" },
  { repo: "edr-spec", from: "MIGRATING.md", to: "content/docs/reference/edr/migrating.mdx", mode: "doc" },
  { repo: "edr-spec", from: "examples/01-tls-on-public-ingress.md", to: "content/docs/reference/edr/examples/tls-on-public-ingress.mdx", mode: "example" },
  { repo: "edr-spec", from: "examples/05-public-read-buckets.md", to: "content/docs/reference/edr/examples/public-read-buckets.mdx", mode: "example" },
  { repo: "edr-spec", from: "examples/09-import-boundaries.md", to: "content/docs/reference/edr/examples/import-boundaries.mdx", mode: "example" },
  { repo: "edr-spec", from: "schema/edr-v1.2.schema.json", to: "public/schema/edr-v1.2.schema.json", mode: "raw" },
  { repo: "edr-spec", from: "schema/edr-v1.1.schema.json", to: "public/schema/edr-v1.1.schema.json", mode: "raw" },
  { repo: "edr-spec", from: "schema/edr-v1.0.schema.json", to: "public/schema/edr-v1.0.schema.json", mode: "raw" },
  { repo: "edr-spec", from: "schema/edr-v0.2.schema.json", to: "public/schema/edr-v0.2.schema.json", mode: "raw" },
];

const folderMeta: Record<string, { title: string; pages: string[] }> = {
  "content/docs/how-to/cli": {
    title: "CLI guides",
    pages: ["hooks", "platforms", "rules-files", "github-action", "gitlab", "azure-pipelines", "atlantis", "kubernetes", "baseline", "adapters", "templates", "eslint-rules", "semgrep-templates", "archunit-rules", "llm-checks", "deliver"],
  },
  "content/docs/reference/cli": {
    title: "CLI reference",
    pages: ["cli-reference", "mcp", "sarif", "security", "telemetry"],
  },
  "content/docs/how-to/server": {
    title: "Control plane guides",
    pages: ["install", "local-stack", "login", "github-app", "hcp-terraform-run-task"],
  },
  "content/docs/reference/server": {
    title: "Control plane reference",
    pages: ["architecture", "roles", "tenants", "database", "audit-log", "verdicts", "web-app", "telemetry", "evals"],
  },
  "content/docs/reference/edr": {
    title: "EDR specification",
    pages: ["v1.2", "v1.1", "v1.0", "v0.2", "migrating", "schemas", "examples"],
  },
  "content/docs/reference/edr/examples": {
    title: "Examples",
    pages: ["tls-on-public-ingress", "public-read-buckets", "import-boundaries"],
  },
};

function loadPins(): Sources {
  const parsed = JSON.parse(readFileSync(join(root, "sources.json"), "utf8")) as Sources;
  for (const pin of [parsed["edr-spec"], parsed["ipso-server"]]) {
    if (!/^[0-9a-f]{40}$/.test(pin.commit)) throw new Error(`pin ${pin.repository} is not a 40 character commit`);
  }
  return parsed;
}

function repoDir(name: "ipso" | "edr-spec" | "ipso-server"): string {
  if (name === "ipso") return process.env.IPSO_DOCS_DIR ? dirname(process.env.IPSO_DOCS_DIR) : join(root, "..");
  if (name === "edr-spec") return process.env.IPSO_EDR_SPEC_DIR ?? join(root, "..", "..", "edr-spec");
  return process.env.IPSO_SERVER_DIR ?? join(root, "..", "..", "ipso-server");
}

function readPinned(dir: string, commit: string, path: string): Buffer {
  try {
    return execFileSync("git", ["-C", dir, "show", `${commit}:${path}`], { maxBuffer: 20_000_000 });
  } catch {
    throw new Error(`cannot read ${path} at ${commit} from ${dir}`);
  }
}

function readCopy(sources: Sources, copy: Copy): Buffer {
  if (copy.repo === "ipso") {
    const docsRoot = process.env.IPSO_DOCS_DIR ?? join(root, "..", "docs");
    const file = copy.from.replace(/^docs\//, "");
    return readFileSync(join(docsRoot, file));
  }
  const pin = sources[copy.repo];
  const bytes = readPinned(repoDir(copy.repo), pin.commit, copy.from);
  if (copy.repo !== "edr-spec" || !/^spec\/edr-v(?:0\.2|1\.0)\.md$/.test(copy.from)) return bytes;

  // Keep the frozen text upstream. Adapt only the non-normative attribution, before either mirror is written.
  const source = bytes.toString("utf8");
  const adapted = source.replace(/ Those obligations are the probe rules in ADR-\d{4}\. They are not schema checks\./,
    " These obligations are not schema checks.");
  if (adapted === source) throw new Error(`Review the historical edition of ${copy.from}`);
  const note = `> Adapted from [${copy.from}](https://github.com/ipsofacto-io/edr-spec/blob/${pin.commit}/${copy.from}) by the ipso project under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A non-normative citation was removed. The requirements are unchanged.`;
  return Buffer.from(`${adapted.trimEnd()}\n\n${note}\n`);
}

function schemaPage(): string {
  return `---
title: "JSON Schema"
description: "JSON Schema files for EDR v1.2, v1.1, v1.0, and v0.2."
---

The schema files are served from this site.

- [EDR v1.2](/schema/edr-v1.2.schema.json)
- [EDR v1.1](/schema/edr-v1.1.schema.json)
- [EDR v1.0](/schema/edr-v1.0.schema.json)
- [EDR v0.2](/schema/edr-v0.2.schema.json)
`;
}

function siteUrl(to: string): string {
  const relative = to.replace(/^content\/docs\//, "").replace(/\.mdx$/, "");
  const trimmed = relative.endsWith("/index") ? relative.slice(0, -"/index".length) : relative;
  return trimmed === "" ? "/" : `/${trimmed}`;
}

function serverNotice(commit: string): string {
  return `# License of the copied ipso-server files\n\nCopyright 2026 Luca Bertelli.\n\nThese files are a pinned copy of public files from \`ipsofacto-io/ipso-server\` at \`${commit}\`. The terms are in LICENSE in this directory. They stay under FSL-1.1-ALv2 and are not covered by the Apache-2.0 license of \`ipso\`. The canonical OpenAPI document remains \`api/openapi.yaml\` in \`ipso-server\`.\n`;
}

function linkContext(sources: Sources, copy: Copy, pages: ReadonlyMap<string, string>): DocLinkContext {
  const repository = copy.repo === "ipso" ? "ipsofacto-io/ipso" : `ipsofacto-io/${copy.repo}`;
  const commit = copy.repo === "ipso" ? "main" : sources[copy.repo].commit;
  const license = copy.repo === "ipso-server" ? readPinned(repoDir("ipso-server"), sources["ipso-server"].commit, "LICENSE").toString("utf8").trim() : "";
  const notice = `This page is a pinned copy of a public file from ipsofacto-io/ipso-server at \`${commit}\`.`;
  const terms = "It is licensed under the Functional Source License, Version 1.1, ALv2 Future License. It is not covered by the Apache-2.0 license of ipso.";
  const preface = copy.repo === "ipso-server" ? `${notice} ${terms} The terms are at the end of the page.` : undefined;
  const closing = copy.repo === "ipso-server" ? `Copyright 2026 Luca Bertelli.\n\n${license}` : undefined;
  return { sourcePath: copy.from, repository, commit, pages, preface, closing, description: copy.description };
}

export function planFiles(sources = loadPins()): PlannedFile[] {
  // Two repositories can have a file with the same path, so each has its own map.
  const pages: Record<Copy["repo"], Map<string, string>> = { ipso: new Map(), "edr-spec": new Map(), "ipso-server": new Map() };
  for (const copy of copies) {
    if (copy.mode !== "raw") pages[copy.repo].set(copy.from, siteUrl(copy.to));
  }
  const planned: PlannedFile[] = [];
  const diagrams = new Set<Copy>();
  for (const copy of copies) {
    const bytes = readCopy(sources, copy);
    const links = copy.mode === "doc" ? linkContext(sources, copy, pages[copy.repo]) : undefined;
    if (links && copy.diagram) {
      const path = `diagrams/${copy.diagram}.svg`;
      links.image = (href) => {
        if (href !== path) throw new Error(`Unexpected image in ${copy.from}: ${href}`);
        diagrams.add(copy);
        return `/diagrams/${copy.repo}/${copy.diagram}.svg`;
      };
    }
    const body = copy.mode === "raw" ? bytes : Buffer.from(wrapMarkdown(bytes.toString("utf8"), copy.mode, links));
    planned.push({ path: copy.to, bytes: body });
    if (copy.mode !== "raw") {
      const synced = copy.to.replace(/^content\/docs\//, "content/synced/");
      planned.push({ path: synced, bytes: bytes });
    }
  }
  planned.push({ path: "content/docs/reference/edr/schemas.mdx", bytes: Buffer.from(schemaPage()) });
  const license = readPinned(repoDir("ipso-server"), sources["ipso-server"].commit, "LICENSE");
  const notice = Buffer.from(serverNotice(sources["ipso-server"].commit));
  // A pinned guide may predate its illustration. Read both layouts only when it references one.
  for (const { repo, diagram } of diagrams) {
    for (const suffix of [".svg", "-narrow.svg"]) {
      const from = `docs/diagrams/${diagram}${suffix}`;
      const to = `public/diagrams/${repo}/${diagram}${suffix}`;
      planned.push({ path: to, bytes: readCopy(sources, { repo, from, to, mode: "raw" }) });
    }
  }
  const serverDirs = ["content/synced/ipso-server", "content/synced/how-to/server", "content/synced/reference/server"];
  if (Array.from(diagrams).some(({ repo }) => repo === "ipso-server")) serverDirs.push("public/diagrams/ipso-server");
  for (const dir of serverDirs) {
    planned.push({ path: `${dir}/LICENSE`, bytes: license });
    planned.push({ path: `${dir}/NOTICE.md`, bytes: notice });
  }
  const edrCommit = sources["edr-spec"].commit;
  const edrCc = readPinned(repoDir("edr-spec"), edrCommit, "LICENSE-CC-BY");
  const edrApache = readPinned(repoDir("edr-spec"), edrCommit, "LICENSE-APACHE");
  const edrNotice = Buffer.from(
    `# License of the copied edr-spec files\n\nThese files use public files from \`ipsofacto-io/edr-spec\` at \`${edrCommit}\`. The v0.2 and v1.0 texts are attributed adaptations with one non-normative citation omitted. Spec text and examples stay under CC-BY-4.0 (\`LICENSE-CC-BY\`). JSON Schema files stay under Apache-2.0 (\`LICENSE-APACHE\`). They are not relicensed by the Apache-2.0 license of \`ipso\` beyond that Apache copy.\n`,
  );
  for (const dir of ["content/synced/reference/edr", "content/synced/reference/edr/examples"]) {
    planned.push({ path: `${dir}/LICENSE-CC-BY`, bytes: edrCc });
    planned.push({ path: `${dir}/NOTICE.md`, bytes: edrNotice });
  }
  planned.push({ path: "public/schema/LICENSE-APACHE", bytes: edrApache });
  planned.push({ path: "public/schema/NOTICE.md", bytes: edrNotice });
  for (const [dir, meta] of Object.entries(folderMeta)) {
    planned.push({
      path: `${dir}/meta.json`,
      bytes: Buffer.from(`${JSON.stringify({ title: meta.title, pages: meta.pages, collapsible: true, defaultOpen: false }, null, 2)}\n`),
    });
  }
  planned.sort((a, b) => a.path.localeCompare(b.path));
  return planned;
}

const ownedDirs = ["content/synced", "public/schema", "public/diagrams", ...Object.keys(folderMeta)];

function listFiles(dir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(relative(root, full));
  }
  return out;
}

function checkOwned(planned: PlannedFile[]): string[] {
  const expected = new Set(planned.map((file) => file.path));
  const problems: string[] = [];
  for (const dir of ownedDirs) {
    for (const found of listFiles(join(root, dir))) {
      if (!expected.has(found)) problems.push(`unexpected ${found}`);
    }
  }
  for (const file of planned) {
    const full = join(root, file.path);
    let current: Buffer;
    try {
      current = readFileSync(full);
    } catch {
      problems.push(`missing ${file.path}`);
      continue;
    }
    if (!current.equals(file.bytes)) problems.push(`drift ${file.path}`);
  }
  return problems;
}

function writePlanned(planned: PlannedFile[]): void {
  for (const dir of ownedDirs) rmSync(join(root, dir), { recursive: true, force: true });
  for (const file of planned) {
    const full = join(root, file.path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, file.bytes);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const planned = planFiles();
  if (process.argv.includes("--check")) {
    const problems = checkOwned(planned);
    if (problems.length > 0) {
      console.error(problems.join("\n"));
      process.exit(1);
    }
    console.log(`sync ok: ${planned.length} files match the pins`);
  } else {
    writePlanned(planned);
    console.log(`synced ${planned.length} files`);
  }
}
