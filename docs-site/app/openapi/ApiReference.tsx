import { useState } from "react";

import { DocsCode } from "../blocks/code-block";
import { DiagramFigure } from "../components/diagrams/DiagramFigure";
import type { Diagram, Point } from "../components/diagrams/model";
import { UseCase } from "../components/use-case/UseCase";
import type { ApiGroup, ApiOperation } from "./model";
import { groupUrl, operationUrl, sections, type ApiListing } from "./navigation";
import { operationCases } from "./operation-cases";
import { operationPurpose } from "./operation-purpose";

const apiMap: Diagram = {
  kind: "map", root: "Which question should the request answer?",
  caption: "Choose a resource group first, then filter by method or path to find the call.",
  branches: [
    { title: "What applies?", detail: "Registry for decisions and scopes. Review for pending proposals.", icon: "book" },
    { title: "What happened?", detail: "Verification for results. Audit for past decisions. Audit log for actions.", icon: "search" },
    { title: "Who has access?", detail: "Identity for invitations and role grants.", icon: "user" },
    { title: "Need a copy?", detail: "Export for encrypted tenant archives.", icon: "archive" },
  ],
};

function OperationFigure({ operation }: { operation: ApiOperation }) {
  const purpose = operationPurpose[operation.operationId];
  const results = operation.responses.filter(({ status }) => /^2\d\d$/.test(status));
  // Unreviewed operations must fail the sitemap check, not show a guessed outcome.
  if (!purpose || !results.length || results.length > 2) return null;
  const input: Point = { title: "Request", detail: purpose.input, icon: "file" };
  const action: Point = { title: operation.method.toUpperCase(), detail: operation.path, icon: "server" };
  const [first, second] = results.map(({ status, description }): Point => ({
    title: `HTTP ${status}`,
    detail: description.replaceAll("`", ""),
    icon: status === "202" ? "clock" : "check",
  }));
  return <DiagramFigure diagram={second
    ? { kind: "fork", caption: purpose.benefit, single: input, action, pair: [first, second] }
    : { kind: "sequence", caption: purpose.benefit, points: [input, action, first] }
  } />;
}

function Method({ method }: { method: string }) {
  return <span className={`docs-method docs-method-${method}`}>{method.toUpperCase()}</span>;
}

export function ApiOperationList({ groups, operations }: { groups: ApiGroup[]; operations: ApiListing[] }) {
  const [query, setQuery] = useState("");
  const shown = sections(groups, operations, query);
  const count = shown.reduce((total, section) => total + section.operations.length, 0);
  const status = query.trim() === "" ? `${operations.length} operations in ${groups.length} groups` : `${count} of ${operations.length} operations match`;

  return (
    <div className="docs-api">
      <p>Every route of the control plane, grouped by resource. The tenant comes from the credential. There is no browser try-it on this site.</p>
      <DiagramFigure diagram={apiMap} />
      <div className="docs-api-filter">
        <label htmlFor="docs-api-filter">Filter operations</label>
        <input
          id="docs-api-filter"
          type="search"
          value={query}
          placeholder="Path, method, or summary"
          autoComplete="off"
          spellCheck={false}
          aria-describedby="docs-api-count"
          onChange={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setQuery("");
          }}
        />
        <p id="docs-api-count" role="status">
          {status}
        </p>
      </div>
      {count === 0 ? <p>No operation matches. Try a resource such as decisions, or a method such as delete.</p> : null}
      {shown.map((section) => (
        <section key={section.group.id} className="docs-api-group" aria-labelledby={section.group.id}>
          <h2 id={section.group.id}>{section.group.title}</h2>
          {section.group.description ? <p>{section.group.description}</p> : null}
          <ul className="docs-api-index">
            {section.operations.map((item) => (
              <li key={item.operationId}>
                <a href={operationUrl(item)}>
                  <Method method={item.method} /> <code>{item.path}</code> <span>{item.summary}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ApiOperationDetail({ operation, group }: { operation: ApiOperation; group: ApiGroup }) {
  const useCase = operationCases[operation.operationId];
  return (
    <div className="docs-api">
      <p className="docs-api-path">
        <Method method={operation.method} />
        <code>{operation.path}</code>
      </p>
      <p>
        <a href={groupUrl(group)}>{group.title} operations</a>
      </p>
      {useCase ? <UseCase useCase={useCase} /> : null}
      <h2 id="call">What the call does</h2>
      {operation.description ? <p>{operation.description}</p> : null}
      <OperationFigure operation={operation} />
      <h2 id="auth">Auth and role</h2>
      <div className="docs-table">
        <table>
          <caption className="docs-sr">Who can call this route</caption>
          <tbody>
            <tr>
              <th scope="row">Credential</th>
              <td>{operation.auth}</td>
            </tr>
            <tr>
              <th scope="row">Role</th>
              <td>{operation.role}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <h2 id="parameters">Parameters</h2>
      {operation.parameters.length === 0 ? (
        <p>None.</p>
      ) : (
        <div className="docs-table">
          <table>
            <caption className="docs-sr">Parameters</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">In</th>
                <th scope="col">Schema</th>
                <th scope="col">Description</th>
              </tr>
            </thead>
            <tbody>
              {operation.parameters.map((parameter) => (
                <tr key={`${parameter.in}-${parameter.name}`}>
                  <td>
                    <code>{parameter.name}</code>
                    {parameter.required ? " required" : ""}
                  </td>
                  <td>{parameter.in}</td>
                  <td>{parameter.schema}</td>
                  <td>{parameter.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2 id="body">Body</h2>
      <p>{operation.body ? <code>{operation.body}</code> : "None."}</p>
      <h2 id="responses">Responses</h2>
      <div className="docs-table">
        <table>
          <caption className="docs-sr">Status codes</caption>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Schema</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            {operation.responses.map((response) => (
              <tr key={response.status}>
                <td>
                  <code>{response.status}</code>
                </td>
                <td>{response.schema}</td>
                <td>{response.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 id="curl">curl</h2>
      <DocsCode lang="sh" source={operation.curl} />
    </div>
  );
}
