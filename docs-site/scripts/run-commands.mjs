// Runs the commands the pages mark, so a page fails here when it no longer matches the CLI.
//
// The words after the language of a fence are the marks. Readers don't see them.
//   ```bash run            runs the block. "exit=1" is the exit code when it isn't 0. "output=none" means it prints nothing.
//   ```text output         is exactly what the block above it printed. Any language works.
//   ```md file=docs/a.md   writes the block to that file.
//
// A page runs from top to bottom in its own empty Git repository. Files the reader already has, such as a plan, come
// from fixtures/<page url>/. IPSO_BIN names the binary to test. Without it, the script builds cmd/ipso.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const content = join(root, "content/docs");

function markedBlocks(source) {
  const blocks = [];
  let open;
  for (const [index, line] of source.split("\n").entries()) {
    if (open) {
      if (line.trim() === open.ticks) open = void blocks.push(open);
      else open.lines.push(line.startsWith(open.indent) ? line.slice(open.indent.length) : line);
      continue;
    }
    const fence = /^( *)(`{3,})\S*(.*)$/.exec(line);
    if (fence) open = { indent: fence[1], ticks: fence[2], marks: fence[3].trim().split(/\s+/).filter(Boolean), line: index + 1, lines: [] };
  }
  return blocks.filter(({ marks }) => marks.length > 0).map(({ marks, line, lines }) => {
    const unknown = marks.find((mark) => !/^(run|output|exit=\d+|output=none|file=[\w./-]+)$/.test(mark));
    if (unknown) throw new Error(`line ${line}: unknown mark ${unknown}`);
    const value = (name) => marks.find((mark) => mark.startsWith(`${name}=`))?.slice(name.length + 1);
    return { line, text: `${lines.join("\n")}\n`, run: marks.includes("run"), output: marks.includes("output"), silent: value("output") === "none", exit: Number(value("exit") ?? 0), file: value("file") };
  });
}

function runPage(blocks, fixture, cwd, env) {
  execFileSync("git", ["init", "-q"], { cwd });
  if (existsSync(fixture)) {
    cpSync(fixture, cwd, { recursive: true, filter: (path) => {
      if (lstatSync(path).isSymbolicLink()) throw new Error(`${path}: a fixture can't be a link`);
      return true;
    } });
  }
  let printed;
  for (const block of blocks) {
    const fail = (message) => {
      throw new Error(`line ${block.line}: ${message}\n--- printed\n${printed ?? ""}`);
    };
    if (block.file) {
      const target = join(cwd, block.file);
      if (!target.startsWith(`${cwd}/`)) fail(`${block.file} is outside the repository`);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, block.text);
    } else if (block.run) {
      const result = spawnSync("bash", ["-euo", "pipefail", "-c", `exec 2>&1\n${block.text}`], { cwd, env, encoding: "utf8", input: "", timeout: 60_000 });
      printed = result.stdout;
      if (result.status !== block.exit) fail(`exit ${result.status ?? result.signal}, not ${block.exit}`);
      if (block.silent && printed !== "") fail("expected no output");
    } else if (block.output) {
      if (printed === undefined) fail("no command ran before this output");
      if (printed.trimEnd() !== block.text.trimEnd()) fail(`the page shows different output\n--- page\n${block.text}`);
    } else fail("a mark needs run, output or file");
  }
}

const work = mkdtempSync(join(tmpdir(), "docs-commands-"));
let failed = 0;
let ran = 0;
try {
  const bin = join(work, "bin");
  mkdirSync(bin);
  if (process.env.IPSO_BIN) symlinkSync(resolve(process.env.IPSO_BIN), join(bin, "ipso"));
  else execFileSync("go", ["build", "-o", join(bin, "ipso"), "./cmd/ipso"], { cwd: join(root, ".."), stdio: "inherit" });
  // A page gets no environment variable of the runner and an empty home folder. This is not a sandbox.
  const home = join(work, "home");
  mkdirSync(home);
  const env = { PATH: `${bin}${delimiter}${process.env.PATH}`, HOME: home, TMPDIR: work };

  for (const path of readdirSync(content, { recursive: true }).filter((name) => name.endsWith(".mdx")).sort()) {
    const page = path.replace(/\.mdx$/, "");
    try {
      const blocks = markedBlocks(readFileSync(join(content, path), "utf8"));
      const commands = blocks.filter((block) => block.run).length;
      if (commands === 0 && /^tutorials\/(?!index$)/.test(page)) throw new Error("a tutorial has to run at least one command");
      if (blocks.length === 0) continue;
      runPage(blocks, join(root, "fixtures", page), mkdtempSync(join(work, "page-")), env);
      ran += commands;
      console.log(`PASS /${page} (${commands})`);
    } catch (error) {
      failed += 1;
      console.error(`FAIL /${page}: ${error.message}`);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (ran === 0) console.error("no marked command ran");
process.exit(failed > 0 || ran === 0 ? 1 : 0);
