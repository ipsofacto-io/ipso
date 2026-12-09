import { spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const port = 8787;
const base = `http://127.0.0.1:${port}`;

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

const child = spawn("npx", ["wrangler", "dev", "--config", "build/smoke.wrangler.json", "--local", "--port", String(port), "--ip", "127.0.0.1"], {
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

async function ready() {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    try {
      // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- local wrangler smoke over loopback
      await fetch(base);
      return;
    } catch {
      // The dev server is still starting.
    }
    await delay(250);
  }
  throw new Error(`wrangler did not listen on ${base}\n${log.slice(-2000)}`);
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
  ];
  for (const [path, type] of paths) {
    // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- local wrangler smoke over loopback
    const response = await fetch(`${base}${path}`);
    if (!response.ok) throw new Error(`${path} returned ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes(type)) throw new Error(`${path} content-type ${contentType}`);
    const policy = response.headers.get("content-security-policy") ?? "";
    if (!policy.includes("wasm-unsafe-eval") || policy.includes("http:") || policy.includes("unsafe-inline")) throw new Error(`${path} CSP ${policy}`);
    if (type === "text/html") {
      const html = await response.text();
      const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
      if (!nonce || !html.includes(`nonce="${nonce}"`)) throw new Error(`${path} script nonce missing`);
      if (!html.includes("<title>") || html.includes("Not found | ipso docs")) throw new Error(`${path} title`);
    }
  }
  // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- local wrangler smoke over loopback
  const markdown = await fetch(`${base}/tutorials/quickstart`, { headers: { accept: "text/markdown" } });
  if (!markdown.ok) throw new Error(`markdown returned ${markdown.status}`);
  if (!(markdown.headers.get("content-type") ?? "").includes("text/markdown")) throw new Error("markdown content-type");
  const markdownPolicy = markdown.headers.get("content-security-policy") ?? "";
  if (!markdownPolicy.includes("wasm-unsafe-eval") || markdownPolicy.includes("http:") || markdownPolicy.includes("unsafe-inline")) {
    throw new Error(`markdown CSP ${markdownPolicy}`);
  }
  if (!(markdown.headers.get("vary") ?? "").toLowerCase().includes("accept")) throw new Error("markdown vary");
  const body = await markdown.text();
  if (!body.includes("ipso init")) throw new Error("markdown body");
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
