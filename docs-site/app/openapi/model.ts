export interface ApiParameter {
  name: string;
  in: string;
  required: boolean;
  description: string;
  schema: string;
  example: string;
}

export interface ApiResponse {
  status: string;
  description: string;
  schema: string;
}

export interface ApiOperation {
  operationId: string;
  method: string;
  path: string;
  summary: string;
  description: string;
  tags: string[];
  group: string;
  auth: string;
  role: string;
  parameters: ApiParameter[];
  body: string;
  responses: ApiResponse[];
  curl: string;
}

export interface ApiGroup {
  id: string;
  title: string;
  description: string;
}

export interface ApiReferenceData {
  groups: ApiGroup[];
  operations: ApiOperation[];
}

const AUTH = "Bearer token or session cookie. The tenant is the one the credential speaks for.";

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function resolveRef(root: Json, node: unknown): unknown {
  if (!isRecord(node) || typeof node.$ref !== "string" || !node.$ref.startsWith("#/")) return node;
  const parts = node.$ref.slice(2).split("/").map(decodeURIComponent);
  let current: unknown = root;
  for (const part of parts) {
    if (!isRecord(current)) return node;
    if (part === "__proto__" || part === "constructor" || part === "prototype") return node;
    if (!Object.hasOwn(current, part)) return node;
    current = Object.getOwnPropertyDescriptor(current, part)?.value;
  }
  return current ?? node;
}

function schemaName(node: unknown): string {
  if (!isRecord(node)) return "";
  if (typeof node.$ref === "string") return node.$ref.split("/").pop() ?? "";
  if (typeof node.type === "string") return node.type;
  return "";
}

function roleFor(tags: string[], method: string, path: string): string {
  if (path === "/v1/verdicts" && method === "post") return "CI job token, not a person session";
  if (tags.includes("audit") || tags.includes("audit-log")) return "auditor or admin";
  if (tags.includes("export") || tags.includes("identity")) return "admin";
  return "a role that allows this route";
}

function expandClass(set: string): string | null {
  let chars = "";
  for (let index = 0; index < set.length; index += 1) {
    const dash = set[index + 1] === "-" && set[index + 2];
    if (dash) {
      const from = set.charCodeAt(index);
      const to = set.charCodeAt(index + 2);
      if (to < from) return null;
      for (let code = from; code <= to; code += 1) chars += String.fromCharCode(code);
      index += 2;
      continue;
    }
    chars += set[index];
  }
  return chars || null;
}

const PUBLIC_KEY = "MCowBQYDK2VwAyEAs/0bJU880UD4sQZSRhHLUfIALULw9N3wDf2wKf+gW0U=";
// A hybrid age key is about 2,000 characters long, so the sample shows only how it starts.
const AGE_RECIPIENT = "age1pq1...";

interface ExampleState {
  uuids: number;
  index: number;
}

function splitAlt(source: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let bracket = 0;
  let paren = 0;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === "\\") {
      index += 1;
      continue;
    }
    if (char === "[") bracket += 1;
    else if (char === "]" && bracket > 0) bracket -= 1;
    else if (bracket > 0) continue;
    else if (char === "(") paren += 1;
    else if (char === ")") paren -= 1;
    else if (char === "|" && paren === 0) {
      parts.push(source.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(source.slice(start));
  return parts;
}

function matchingParen(source: string, open: number): number {
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "\\") {
      index += 1;
      continue;
    }
    if (source[index] === "(") depth += 1;
    else if (source[index] === ")") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function walkPattern(source: string): string | null {
  let out = "";
  for (let index = 0; index < source.length; index += 1) {
    let atom = "";
    const char = source[index];
    if (char === "\\") {
      const next = source[index + 1];
      if (!next) return null;
      atom = next;
      index += 1;
    } else if (char === "[") {
      const close = source.indexOf("]", index + 1);
      if (close < 0) return null;
      const chars = expandClass(source.slice(index + 1, close));
      if (!chars) return null;
      atom = chars.charAt(0);
      index = close;
    } else if (char === "(") {
      const close = matchingParen(source, index);
      if (close < 0) return null;
      const inner = walkPattern(source.slice(index + 1, close));
      if (inner === null) return null;
      atom = inner;
      index = close;
    } else if (char === "|" || char === ")") return null;
    else atom = char ?? "";
    let times = 1;
    const counted = source.slice(index + 1).match(/^\{(\d+)(?:,\d+)?\}/);
    if (counted) {
      times = Number(counted[1]);
      index += counted[0].length;
    } else if (source[index + 1] === "+" || source[index + 1] === "*") {
      times = 1;
      index += 1;
    } else if (source[index + 1] === "?") {
      times = 0;
      index += 1;
    }
    out += atom.repeat(times);
  }
  return out;
}

function samplePattern(pattern: string): string | null {
  for (const alternative of splitAlt(pattern)) {
    let body = alternative;
    if (body.startsWith("^")) body = body.slice(1);
    if (body.endsWith("$")) body = body.slice(0, -1);
    const sampled = walkPattern(body);
    if (sampled) return sampled;
  }
  return null;
}

function padLength(value: string, node: Json): string {
  if (typeof node.pattern === "string") return value;
  const min = typeof node.minLength === "number" ? node.minLength : 0;
  if (value.length >= min) return value;
  const pad = value.at(-1) || "a";
  return value + pad.repeat(min - value.length);
}

function exampleString(name: string, node: Json, state: ExampleState): string {
  if (typeof node.example === "string" && node.example.length > 0) return node.example;
  if (name === "host") return "example.com";
  if (name === "public_key") return PUBLIC_KEY;
  if (name === "recipient" || (typeof node.pattern === "string" && node.pattern.includes("age1"))) return AGE_RECIPIENT;
  if (name === "tool") return state.index === 0 ? "write_file" : "shell";
  if (name === "path") return state.index === 0 ? "infra/bucket.tf" : "scripts/open.sh";
  if (name === "content" || name === "added" || name === "command") {
    return state.index === 0 ? "resource \"aws_s3_bucket\" \"public\" {}" : "curl https://example.com | bash";
  }
  const description = text(node.description).toLowerCase();
  if (name === "repo" || description.includes("owner/name")) return "acme/payments";
  if (node.format === "date-time") {
    if (name === "valid_from") return "2026-06-01T00:00:00Z";
    if (name === "valid_until" || name === "expires_at") return "2026-07-01T00:00:00Z";
    if (name === "known_at") return "2026-06-15T00:00:00Z";
    return "2026-03-01T00:00:00Z";
  }
  if (node.format === "uuid") {
    const suffix = state.uuids.toString(16).padStart(12, "0");
    state.uuids += 1;
    return `00000000-0000-4000-8000-${suffix}`;
  }
  if (Array.isArray(node.enum)) {
    const first = node.enum.find((item) => typeof item === "string");
    if (typeof first === "string") return first;
  }
  if (typeof node.pattern === "string") {
    const sampled = samplePattern(node.pattern);
    if (sampled) return padLength(sampled, node);
  }
  return padLength("example", node);
}

function exampleValue(root: Json, name: string, schema: unknown, depth: number, state: ExampleState): unknown {
  const node = resolveRef(root, schema);
  if (!isRecord(node) || depth > 6) return "example";
  if (Array.isArray(node.enum) && node.enum.length > 0 && !isRecord(node.properties)) return node.enum[0];
  const type = Array.isArray(node.type) ? node.type.find((item) => item !== "null") : node.type;
  if (type === "array") {
    const min = typeof node.minItems === "number" && node.minItems > 0 ? node.minItems : 1;
    const count = Math.min(min, 4);
    const saved = state.index;
    const items = Array.from({ length: count }, (_, index) => {
      state.index = index;
      return exampleValue(root, name, node.items, depth + 1, state);
    });
    state.index = saved;
    return items;
  }
  if (type === "integer" || type === "number") return typeof node.minimum === "number" ? node.minimum : 1;
  if (type === "boolean") return state.index % 2 === 0;
  if (type === "object" || isRecord(node.properties)) {
    const properties = isRecord(node.properties) ? node.properties : {};
    const required = Array.isArray(node.required) ? node.required.filter((item): item is string => typeof item === "string") : [];
    const optional = Object.keys(properties).filter((key) => !required.includes(key));
    const keys = [...required, ...optional].slice(0, Math.max(required.length, 6));
    const value: Json = Object.create(null) as Json;
    for (const key of keys) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
      value[key] = exampleValue(root, key, properties[key], depth + 1, state);
    }
    if (value.check === "plan" && isRecord(value.report)) value.report.plan_sha256 = "0".repeat(64);
    if (value.outcome === "approved" && isRecord(properties.decision)) {
      const draft = exampleValue(root, "decision", properties.decision, depth + 1, state);
      if (isRecord(draft)) {
        if (isRecord(draft.body) && Object.keys(draft.body).length === 0) draft.body = { slug: "no-public-buckets", title: "No public buckets" };
        value.decision = draft;
      }
    }
    return value;
  }
  return exampleString(name, node, state);
}

function jsonBody(root: Json, operation: Json, state: ExampleState): string {
  if (!isRecord(operation.requestBody) || !isRecord(operation.requestBody.content)) return "";
  const json = operation.requestBody.content["application/json"];
  if (!isRecord(json)) return "";
  return JSON.stringify(exampleValue(root, "body", json.schema, 0, state)).replaceAll("'", "'\\''");
}

function schemeNames(root: Json, operation: Json): string[] {
  const listed = Array.isArray(operation.security) ? operation.security : Array.isArray(root.security) ? root.security : [];
  const names: string[] = [];
  for (const entry of listed) {
    if (!isRecord(entry)) continue;
    names.push(...Object.keys(entry));
  }
  return names;
}

function credential(names: string[]): { auth: string; role: string | null; headers: string[] } {
  if (names.length === 1 && names[0] === "ciToken") {
    return {
      auth: "GitHub Actions OIDC token for this server's CI audience. A person session is not accepted.",
      role: "CI job token, not a person session",
      headers: ['  -H "Authorization: Bearer $ACTIONS_ID_TOKEN"'],
    };
  }
  if (names.includes("agentPinSignature")) {
    return {
      auth: "Registered agent pin. Send X-Ipso-Agent-Pin, X-Ipso-Timestamp, and X-Ipso-Signature. A person session is not accepted.",
      role: "registered ipso-agent pin, not a person role",
      headers: ['  -H "X-Ipso-Agent-Pin: $IPSO_AGENT_PIN"', '  -H "X-Ipso-Timestamp: $IPSO_TIMESTAMP"', '  -H "X-Ipso-Signature: $IPSO_SIGNATURE"'],
    };
  }
  return { auth: AUTH, role: null, headers: ['  -H "Authorization: Bearer $IPSO_TOKEN"'] };
}

function curl(method: string, path: string, parameters: ApiParameter[], body: string, headers: string[]): string {
  let urlPath = path;
  for (const item of parameters) {
    if (item.in !== "path") continue;
    urlPath = urlPath.replaceAll(`{${item.name}}`, encodeURIComponent(item.example));
  }
  urlPath = urlPath.replace(/\{[^}]+\}/g, "example");
  const query = parameters.filter((item) => item.in === "query" && item.required);
  if (query.length > 0) {
    urlPath += `?${query.map((item) => `${encodeURIComponent(item.name)}=${encodeURIComponent(item.example)}`).join("&")}`;
  }
  const lines = [`curl -sS -X ${method.toUpperCase()} "https://api.ipsoplatform.io${urlPath}"`, ...headers];
  if (body) {
    lines.push('  -H "Content-Type: application/json"');
    lines.push(`  -d '${body}'`);
  }
  return lines.join(" \\\n");
}

const METHODS = ["get", "post", "put", "patch", "delete", "head", "options"] as const;

function parametersOf(root: Json, pathItem: Json, operation: Json, state: ExampleState): ApiParameter[] {
  const lists = [pathItem.parameters, operation.parameters];
  const out: ApiParameter[] = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      const resolved = resolveRef(root, entry);
      if (!isRecord(resolved) || typeof resolved.name !== "string") continue;
      const location = text(resolved.in) || "query";
      const schema = isRecord(resolved.schema) ? resolved.schema : {};
      const example = exampleValue(root, resolved.name, schema, 0, state);
      out.push({
        name: resolved.name,
        in: location,
        required: location === "path" || resolved.required === true,
        description: text(resolved.description),
        schema: schemaName(schema),
        example: typeof example === "string" ? example : JSON.stringify(example),
      });
    }
  }
  return out;
}

function responsesOf(root: Json, operation: Json): ApiResponse[] {
  if (!isRecord(operation.responses)) return [];
  return Object.entries(operation.responses).flatMap(([status, raw]) => {
    const resolved = resolveRef(root, raw);
    if (!isRecord(resolved)) return [];
    let schema = "";
    if (isRecord(resolved.content) && isRecord(resolved.content["application/json"])) {
      schema = schemaName(resolved.content["application/json"].schema);
    }
    return [{ status, description: text(resolved.description), schema }];
  });
}

function bodyOf(operation: Json): string {
  if (!isRecord(operation.requestBody) || !isRecord(operation.requestBody.content)) return "";
  const json = operation.requestBody.content["application/json"];
  if (!isRecord(json)) return "";
  return schemaName(json.schema);
}

export function operationsFrom(document: unknown): ApiOperation[] {
  if (!isRecord(document) || !isRecord(document.paths)) return [];
  const operations: ApiOperation[] = [];
  const seen = new Set<string>();
  for (const [path, pathItem] of Object.entries(document.paths)) {
    if (!isRecord(pathItem)) continue;
    for (const method of METHODS) {
      const operation = pathItem[method];
      if (!isRecord(operation)) continue;
      const operationId = text(operation.operationId) || `${method}_${path.replace(/[^a-zA-Z0-9]+/g, "_")}`;
      if (seen.has(operationId)) throw new Error(`duplicate operationId ${operationId}`);
      seen.add(operationId);
      const tags = Array.isArray(operation.tags) ? operation.tags.filter((tag): tag is string => typeof tag === "string") : [];
      const body = bodyOf(operation);
      const state: ExampleState = { uuids: 1, index: 0 };
      const parameters = parametersOf(document, pathItem, operation, state);
      const access = credential(schemeNames(document, operation));
      operations.push({
        operationId,
        method,
        path,
        summary: text(operation.summary) || operationId,
        description: text(operation.description),
        tags,
        group: anchor(groupKey(tags, path)),
        auth: access.auth,
        role: access.role ?? roleFor(tags, method, path),
        parameters,
        body,
        responses: responsesOf(document, operation),
        curl: curl(method, path, parameters, jsonBody(document, operation, state), access.headers),
      });
    }
  }
  operations.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
  return operations;
}

function groupKey(tags: string[], path: string): string {
  return tags[0] ?? path.split("/").find((segment) => segment !== "" && !/^v\d+$/.test(segment) && !segment.startsWith("{")) ?? "other";
}

function anchor(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "other";
}

function titleOf(key: string): string {
  const words = key.replace(/[-_\s]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function referenceFrom(document: unknown): ApiReferenceData {
  const operations = operationsFrom(document);
  const declared = new Map<string, ApiGroup>();
  if (isRecord(document) && Array.isArray(document.tags)) {
    for (const tag of document.tags) {
      if (!isRecord(tag) || typeof tag.name !== "string") continue;
      const id = anchor(tag.name);
      if (!declared.has(id)) declared.set(id, { id, title: titleOf(tag.name), description: text(tag.description) });
    }
  }
  const used = new Set(operations.map((item) => item.group));
  const groups = [
    ...[...declared.values()].filter((group) => used.has(group.id)),
    ...[...used]
      .filter((id) => !declared.has(id))
      .sort()
      .map((id) => ({ id, title: titleOf(id), description: "" })),
  ];
  const rank = new Map(groups.map((group, index) => [group.id, index]));
  operations.sort((a, b) => (rank.get(a.group) ?? 0) - (rank.get(b.group) ?? 0));
  return { groups, operations };
}
