import { spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import http from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";
import { checkText } from "./publication.mjs";

const port = 8787;
const host = "127.0.0.1";

if (!existsSync(new URL("../build", import.meta.url))) {
  console.error("smoke: build/ is missing. Run npm run build first.");
  process.exit(1);
}

const root = new URL("..", import.meta.url);
writeFileSync(
  new URL("./build/smoke.wrangler.json", root),
  JSON.stringify(
    {
      name: "ipso-docs",
      main: "./server/index.js",
      compatibility_date: "2026-11-25",
      compatibility_flags: ["nodejs_compat"],
      workers_dev: false,
      assets: { directory: "./client" },
    },
    null,
    2,
  ),
);

const child = spawn("npx", ["wrangler", "dev", "--config", "build/smoke.wrangler.json", "--local", "--port", String(port), "--ip", host], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
  env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
});

let log = "";
child.stdout.on("data", (chunk) => {
  log += chunk.toString();
});
child.stderr.on("data", (chunk) => {
  log += chunk.toString();
});

function request(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host, port, path, method: "GET", headers }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        resolve({
          ok: (res.statusCode ?? 500) >= 200 && (res.statusCode ?? 500) < 300,
          status: res.statusCode ?? 500,
          headers: {
            get(name) {
              const value = res.headers[name.toLowerCase()];
              return Array.isArray(value) ? value.join(", ") : (value ?? null);
            },
          },
          async text() {
            return Buffer.concat(chunks).toString("utf8");
          },
        });
      });
    });
    req.on("error", reject);
    req.end();
  });
}

function checkDiagram(path, html) {
  // Inspect server HTML, not the serialized router data or a syntax-highlighted code figure.
  const article = JSDOM.fragment(html).querySelector("#docs-content .docs-prose");
  const shared = article?.querySelector("picture.docs-guide-diagram source[srcset] + img[src]");
  const supplemental = article?.querySelector("figure.docs-diagram");
  if (shared && supplemental) throw new Error(`${path}: duplicate site and shared diagrams`);
  if (shared?.getAttribute("alt")?.trim()) return;
  const scene = article?.querySelector("figure.sc:has(.sc-stage) .sc-all");
  if (scene?.querySelectorAll("li").length >= 2) return;
  const figure = article?.querySelector("figure:is(.architecture-figure, .adoption-figure, .docs-diagram)");
  if (!figure?.querySelector("figcaption")?.textContent.trim() || !figure.querySelector("svg, img")) {
    throw new Error(`${path}: missing diagram or explanation in initial HTML`);
  }
}

// The section indexes list pages.
const withoutCase = /^\/(how-to|explanation|reference|tutorials)?$/;
const cast = /\b(Tom|Emma|Kate|Sarah|James)\b/;

function checkCase(path, chapter) {
  if (withoutCase.test(path)) return;
  const [title, ...text] = chapter.split("\n");
  if (!["Context", "When you need this"].includes(title.trim()) || !cast.test(text.join("\n"))) {
    throw new Error(`${path}: the page doesn't open with a case, but with "${title}"`);
  }
}

/** The first chapter of the server HTML: its heading, then its text. */
function firstChapter(html) {
  const heading = JSDOM.fragment(html).querySelector("#docs-content .docs-prose h2");
  const text = [];
  for (let next = heading?.nextElementSibling; next && next.tagName !== "H2"; next = next.nextElementSibling) text.push(next.textContent);
  return [heading?.textContent ?? "", ...text].join("\n");
}

/** Section links of every page, checked once all pages are read. */
const ids = new Map();
const sectionLinks = [];

function collectSections(path, html) {
  const page = JSDOM.fragment(html);
  ids.set(path, new Set([...page.querySelectorAll("[id]")].map((element) => element.id)));
  for (const link of page.querySelectorAll("#docs-content .docs-prose a[href*='#']")) {
    const target = new URL(link.getAttribute("href"), `http://docs.test${path}`);
    if (target.host === "docs.test") sectionLinks.push([path, target.pathname, decodeURIComponent(target.hash.slice(1))]);
  }
}

function checkSections() {
  const broken = sectionLinks.filter(([, to, id]) => ids.has(to) && !ids.get(to).has(id));
  if (broken.length > 0) throw new Error(`links to sections that don't exist:\n${broken.map(([from, to, id]) => `${from} -> ${to}#${id}`).join("\n")}`);
}

async function ready() {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    try {
      await request("/");
      return;
    } catch {
      // The dev server is still starting.
    }
    await delay(250);
  }
  throw new Error(`wrangler did not listen on ${host}:${port}\n${log.slice(-2000)}`);
}

function stop() {
  if (child.pid) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
  }
}

function forceStop() {
  if (!child.pid) return;
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {
      // already gone
    }
  }
}

let code = 0;
try {
  await ready();
  const paths = [
    ["/", "text/html"],
    ["/api/search?q=quickstart", "application/json"],
    ["/llms.txt", "text/plain"],
    ["/llms-full.txt", "text/plain"],
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
    ["/.well-known/search?q=quickstart", "text/markdown"],
  ];
  for (const [path, type] of paths) {
    const response = await request(path);
    if (!response.ok) throw new Error(`${path} returned ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes(type)) throw new Error(`${path} content-type ${contentType}`);
    const policy = response.headers.get("content-security-policy") ?? "";
    if (policy.includes("wasm-unsafe-eval") || policy.includes("http:") || policy.includes("unsafe-inline")) throw new Error(`${path} CSP ${policy}`);
    const html = await response.text();
    checkText(path, html);
    if (!response.headers.get("content-signal")?.includes("ai-train=no")) throw new Error(`${path} missing content policy`);
    if (type === "text/markdown" && !html.includes("https://docs.ipsoplatform.io/tutorials/quickstart")) throw new Error("missing search source");
    if (type === "text/html") {
      const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
      if (!nonce || !html.includes(`nonce="${nonce}"`)) throw new Error(`${path} script nonce missing`);
      if (!html.includes("<title>") || html.includes("Not found | ipso docs")) throw new Error(`${path} title`);
    }
  }
  const markdown = await request("/tutorials/quickstart", { accept: "text/markdown" });
  if (!markdown.ok) throw new Error(`markdown returned ${markdown.status}`);
  if (!(markdown.headers.get("content-type") ?? "").includes("text/markdown")) throw new Error("markdown content-type");
  const markdownPolicy = markdown.headers.get("content-security-policy") ?? "";
  if (markdownPolicy.includes("wasm-unsafe-eval") || markdownPolicy.includes("http:") || markdownPolicy.includes("unsafe-inline")) {
    throw new Error(`markdown CSP ${markdownPolicy}`);
  }
  if (!(markdown.headers.get("vary") ?? "").toLowerCase().includes("accept")) throw new Error("markdown vary");
  const body = await markdown.text();
  if (!body.includes("ipso init")) throw new Error("markdown body");
  const sitemap = await (await request("/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  if (!urls.includes("/reference/api") || !urls.includes("/tutorials/first-hook")) throw new Error("incomplete sitemap");
  for (const path of urls) {
    for (const accept of ["text/html", "text/markdown"]) {
      const page = await request(path, { accept });
      if (!page.ok || !page.headers.get("content-type")?.includes(accept) || !page.headers.get("vary")?.toLowerCase().includes("accept")) {
        throw new Error(`${path}: invalid ${accept} response (${page.status})`);
      }
      const text = await page.text();
      checkText(path, text);
      if (accept === "text/html") {
        checkDiagram(path, text);
        checkCase(path, firstChapter(text));
        collectSections(path, text);
      } else {
        checkCase(path, text.split(/^## /m)[1] ?? "");
      }
      if (path === "/reference/api" && !text.includes("/reference/api/")) throw new Error(`no operation links in ${accept}`);
    }
  }
  checkSections();
  console.log(`${urls.length} pages checked as HTML and Markdown, ${sectionLinks.length} section links`);
  console.log("smoke ok");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error(log.slice(-2000));
  code = 1;
} finally {
  stop();
  await delay(500);
  if (child.exitCode === null && child.signalCode === null) forceStop();
  process.exit(code);
}
