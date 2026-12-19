import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import { referenceFrom } from "../app/openapi/model.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "content/synced/ipso-server/api/openapi.yaml");
const target = join(root, "app/generated/openapi.json");

const document = parse(readFileSync(source, "utf8")) as unknown;
const reference = referenceFrom(document);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(reference, null, 2)}\n`);
console.log(`openapi: ${reference.operations.length} operations in ${reference.groups.length} groups`);
