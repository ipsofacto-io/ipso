import { useState } from "react";

import { SCOPE_NODES, effectiveDecisions } from "./scope";

export function ScopeWaiverExplorer() {
  const [waiverOn, setWaiverOn] = useState(false);
  const effective = effectiveDecisions(waiverOn);

  return (
    <section className="docs-scope" aria-label="Scope and waiver explorer">
      <ol className="docs-scope-tree">
        {SCOPE_NODES.map((node) => (
          <li key={node.id}>
            <strong>{node.label}</strong>
            <span>{node.decision}</span>
          </li>
        ))}
      </ol>
      <label className="docs-scope-waiver">
        <input type="checkbox" checked={waiverOn} onChange={(event) => setWaiverOn(event.target.checked)} />
        Time-boxed waiver on "Buckets are not public" until 2026-07-01
      </label>
      <table>
        <caption>Effective decisions</caption>
        <thead>
          <tr>
            <th>Scope</th>
            <th>Decision</th>
            <th>Verdict</th>
          </tr>
        </thead>
        <tbody>
          {effective.map((row) => (
            <tr key={row.scope}>
              <td>{row.scope}</td>
              <td>{row.decision}</td>
              <td>{row.verdict === "waived" ? "Waived until 2026-07-01" : "Applies"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
