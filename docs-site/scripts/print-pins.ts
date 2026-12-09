import { appendFileSync } from "node:fs";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = JSON.parse(readFileSync(join(root, "sources.json"), "utf8")) as {
  "edr-spec": { commit: string };
  "ipso-server": { commit: string };
};
const lines = `edr=${sources["edr-spec"].commit}\nserver=${sources["ipso-server"].commit}\n`;
const output = process.env.GITHUB_OUTPUT;
if (output) appendFileSync(output, lines);
else process.stdout.write(lines);
