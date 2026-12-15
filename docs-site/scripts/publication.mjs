import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// User ADR folders, import formats and EDR cross-references are public product features.
export function checkText(path, text) {
  const internal = /\bADR(?:[-_ ]|%2D|&#45;)*(?:\d{4,}|NNNN)\b|\bipso-(?:spec|ops|ee)\b|github\.com\/ipsofacto-io\/ipso-brand-kit\b/i;
  const match = internal.exec(text) ?? /\bIPSO-\d+\b/.exec(text);
  if (match) throw new Error(`${path}:${text.slice(0, match.index).split("\n").length}: internal reference in publication`);
}

function scan(dir) {
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, file.name);
    if (file.isDirectory()) scan(path);
    else if (/\.(?:mdx?|txt|html|xml|json|ya?ml|[cm]?js|map|svg|css)$/i.test(path)) {
      checkText(path, readFileSync(path, "utf8"));
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const dir of ["content", "app/generated", "public", "build"]) scan(dir);
}
