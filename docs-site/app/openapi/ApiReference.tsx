import { DocsCode } from "../blocks/code-block";
import type { ApiOperation } from "./model";

export function ApiReference({ operations = [], operation }: { operations?: ApiOperation[]; operation?: ApiOperation }) {
  if (!operation) {
    return (
      <div className="docs-api">
        <p>Every route of the control plane. The tenant comes from the credential. There is no browser try-it on this site.</p>
        <ul className="docs-api-index">
          {operations.map((item) => (
            <li key={item.operationId}>
              <a href={`/reference/api/${item.operationId}`}>
                <span className={`docs-method docs-method-${item.method}`}>{item.method.toUpperCase()}</span>
                <code>{item.path}</code>
                <span>{item.summary}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="docs-api">
      <p>
        <a href="/reference/api">All operations</a>
      </p>
      <p className="docs-api-path">
        <span className={`docs-method docs-method-${operation.method}`}>{operation.method.toUpperCase()}</span>
        <code>{operation.path}</code>
      </p>
      {operation.description ? <p>{operation.description}</p> : null}
      <h2 id="auth">Auth and role</h2>
      <table>
        <caption>Who can call this route</caption>
        <tbody>
          <tr>
            <th>Credential</th>
            <td>{operation.auth}</td>
          </tr>
          <tr>
            <th>Role</th>
            <td>{operation.role}</td>
          </tr>
        </tbody>
      </table>
      <h2 id="parameters">Parameters</h2>
      {operation.parameters.length === 0 ? (
        <p>None.</p>
      ) : (
        <table>
          <caption>Parameters</caption>
          <thead>
            <tr>
              <th>Name</th>
              <th>In</th>
              <th>Schema</th>
              <th>Description</th>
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
      )}
      <h2 id="body">Body</h2>
      <p>{operation.body ? <code>{operation.body}</code> : "None."}</p>
      <h2 id="responses">Responses</h2>
      <table>
        <caption>Status codes</caption>
        <thead>
          <tr>
            <th>Status</th>
            <th>Schema</th>
            <th>Description</th>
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
      <h2 id="curl">curl</h2>
      <DocsCode lang="sh" source={operation.curl} />
    </div>
  );
}
