import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import reference from "../generated/openapi.json";
import { ApiOperationDetail, ApiOperationList } from "./ApiReference";
import type { ApiGroup, ApiOperation, ApiReferenceData } from "./model";
import { matches, pager, sections } from "./navigation";
import { operationPurpose } from "./operation-purpose";

const { groups, operations } = reference as ApiReferenceData;

function operation(operationId: string, method: string, path: string, group: string, summary: string): ApiOperation {
  return { operationId, method, path, group, summary, description: "", tags: [group], auth: "", role: "", parameters: [], body: "", responses: [], curl: "" };
}

const fixtureGroups: ApiGroup[] = [
  { id: "registry", title: "Registry", description: "Decisions and scopes." },
  { id: "audit-log", title: "Audit log", description: "The hash chain." },
];

const fixture = [
  operation("list_decisions", "get", "/v1/decisions", "registry", "List the decisions in force."),
  operation("retire_scope", "delete", "/v1/scopes/{id}", "registry", "Retire a scope."),
  operation("read_audit_log", "get", "/v1/audit-log", "audit-log", "Read the hash chain."),
];

describe("API navigation helpers", () => {
  it("matches every word of the query against method, path, summary, and id", () => {
    const [list, retire] = fixture;
    if (!list || !retire) throw new Error("fixture missing");
    expect(matches(retire, "DELETE scopes")).toBe(true);
    expect(matches(retire, "delete decisions")).toBe(false);
    expect(matches(list, "in force")).toBe(true);
    expect(matches(list, "list_decisions")).toBe(true);
  });

  it("drops groups with no match and keeps the API order", () => {
    expect(sections(fixtureGroups, fixture).map((section) => section.operations.length)).toEqual([2, 1]);
    expect(sections(fixtureGroups, fixture, "  chain ").map((section) => section.group.id)).toEqual(["audit-log"]);
  });

  it("walks the operations in API order and starts from the index", () => {
    expect(pager(fixture, "list_decisions")).toEqual({
      previous: { name: "Control plane API", url: "/reference/api" },
      next: { name: "Retire a scope.", url: "/reference/api/retire_scope" },
    });
    expect(pager(fixture, "read_audit_log")).toEqual({
      previous: { name: "Retire a scope.", url: "/reference/api/retire_scope" },
      next: undefined,
    });
    expect(pager(fixture, "missing")).toEqual({});
  });
});

describe("the API index", () => {
  it("shows one headed section per group with its operations", () => {
    render(<ApiOperationList groups={groups} operations={operations} />);
    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(groups.map((group) => group.title));
    const registry = screen.getByRole("region", { name: "Registry" });
    expect(within(registry).getByRole("link", { name: "GET /v1/decisions List the decisions in force, each at its highest version." })).toHaveAttribute("href", "/reference/api/list_decisions");
    expect(screen.getByRole("status")).toHaveTextContent(`${operations.length} operations in ${groups.length} groups`);
  });

  it("filters by method and path, announces the count, and clears on Escape", () => {
    render(<ApiOperationList groups={fixtureGroups} operations={fixture} />);
    const box = screen.getByRole("searchbox", { name: "Filter operations" });
    fireEvent.change(box, { target: { value: "delete scopes" } });
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 operations match");
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/reference/api/retire_scope"]);
    expect(screen.queryByRole("heading", { name: "Audit log" })).toBeNull();
    fireEvent.change(box, { target: { value: "nothing like this" } });
    expect(screen.getByRole("status")).toHaveTextContent("0 of 3 operations match");
    expect(screen.getByText(/No operation matches/)).toBeInTheDocument();
    fireEvent.keyDown(box, { key: "Escape" });
    expect(box).toHaveValue("");
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});

describe("an API operation", () => {
  it("has a reviewed explanation for exactly the operations in the pinned contract", () => {
    expect(Object.keys(operationPurpose).sort()).toEqual(operations.map((op) => op.operationId).sort());
    expect(new Set(Object.values(operationPurpose).map((purpose) => purpose.benefit)).size).toBe(operations.length);
  });

  it.each(operations)("illustrates the request and every successful outcome of $operationId", (op) => {
    const group = groups.find((item) => item.id === op.group)!;
    const { container } = render(<ApiOperationDetail operation={op} group={group} />);
    const figure = container.querySelector("figure.docs-diagram")!;
    expect(figure.querySelector("figcaption")?.textContent).toBe(operationPurpose[op.operationId].benefit);
    expect(figure).toHaveTextContent(op.method.toUpperCase());
    expect(figure).toHaveTextContent(op.path);
    const successes = op.responses.filter(({ status }) => status.startsWith("2"));
    for (const { status, description } of successes) {
      expect(figure).toHaveTextContent(`HTTP ${status}`);
      expect(figure).toHaveTextContent(description.replaceAll("`", ""));
    }
    expect(figure.querySelectorAll(".dg-pair .dg-point")).toHaveLength(successes.length > 1 ? successes.length : 0);
  });

  it("links back to its group on the index", () => {
    const [list] = fixture;
    const [registry] = fixtureGroups;
    if (!list || !registry) throw new Error("fixture missing");
    render(<ApiOperationDetail operation={list} group={registry} />);
    expect(screen.getByRole("link", { name: "Registry operations" })).toHaveAttribute("href", "/reference/api#registry");
  });
});
