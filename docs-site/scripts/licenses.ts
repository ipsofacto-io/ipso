export const ALLOWED: ReadonlySet<string> = new Set([
  "MIT",
  "ISC",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "0BSD",
  "OFL-1.1",
]);

export interface LockPackage {
  license?: unknown;
  dev?: boolean;
  devOptional?: boolean;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

export interface Lock {
  lockfileVersion?: number;
  packages?: Record<string, LockPackage>;
}

export function isAllowed(license: string): boolean {
  const expression = license.replace(/^\(|\)$/g, "");
  return expression.split(/\s+AND\s+/).every((term) => term.split(/\s+OR\s+/).some((alternative) => ALLOWED.has(alternative.trim())));
}

export interface Report {
  shipped: number;
  offenders: string[];
}

function resolveKey(packages: Record<string, LockPackage>, name: string): string | undefined {
  const direct = `node_modules/${name}`;
  if (packages[direct]) return direct;
  return Object.keys(packages).find((key) => key.endsWith(`/node_modules/${name}`));
}

/** Packages reachable from production dependencies. Dev and optional build tools are not in that set. */
export function shippedKeys(lock: Lock): string[] {
  const packages = lock.packages ?? {};
  const root = packages[""];
  const keys: string[] = [];
  const seen = new Set<string>();
  const queue = [...Object.keys(root?.dependencies ?? {}), ...Object.keys(root?.optionalDependencies ?? {})];
  while (queue.length > 0) {
    const name = queue.pop();
    if (!name) continue;
    const key = resolveKey(packages, name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    keys.push(key);
    const pkg = packages[key];
    queue.push(...Object.keys(pkg?.dependencies ?? {}), ...Object.keys(pkg?.optionalDependencies ?? {}));
  }
  return keys;
}

export function check(lock: Lock): Report {
  const packages = lock.packages ?? {};
  const keys = shippedKeys(lock);
  const offenders = keys.flatMap((name) => {
    const license = packages[name]?.license;
    const value = typeof license === "string" ? license : null;
    return value !== null && isAllowed(value) ? [] : [`${name.replace(/^.*node_modules\//, "")}: ${value ?? "no licence in the lockfile"}`];
  });
  return { shipped: keys.length, offenders };
}
