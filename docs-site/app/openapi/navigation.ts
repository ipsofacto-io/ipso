import type { Neighbour } from "../shell/DocsShell";
import type { ApiGroup, ApiOperation } from "./model";

export const API_INDEX = { name: "Control plane API", url: "/reference/api" };

export type ApiListing = Pick<ApiOperation, "operationId" | "method" | "path" | "summary" | "group">;

export interface GroupSection {
  group: ApiGroup;
  operations: ApiListing[];
}

export function listing({ operationId, method, path, summary, group }: ApiListing): ApiListing {
  return { operationId, method, path, summary, group };
}

export function operationUrl(operation: ApiListing): string {
  return `${API_INDEX.url}/${operation.operationId}`;
}

export function groupUrl(group: ApiGroup): string {
  return `${API_INDEX.url}#${group.id}`;
}

export function matches(operation: ApiListing, query: string): boolean {
  const haystack = `${operation.method} ${operation.path} ${operation.summary} ${operation.operationId}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export function sections(groups: ApiGroup[], operations: ApiListing[], query = ""): GroupSection[] {
  return groups.flatMap((group) => {
    const listed = operations.filter((operation) => operation.group === group.id && matches(operation, query.trim()));
    return listed.length > 0 ? [{ group, operations: listed }] : [];
  });
}

export function pager(operations: ApiListing[], operationId: string): { previous?: Neighbour; next?: Neighbour } {
  const at = operations.findIndex((operation) => operation.operationId === operationId);
  if (at < 0) return {};
  const before = operations[at - 1];
  const after = operations[at + 1];
  return {
    previous: before ? { name: before.summary, url: operationUrl(before) } : API_INDEX,
    next: after ? { name: after.summary, url: operationUrl(after) } : undefined,
  };
}
