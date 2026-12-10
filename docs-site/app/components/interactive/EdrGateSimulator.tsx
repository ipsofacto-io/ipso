import { useState } from "react";

import { Status } from "../../brand/components/Status";
import { GATE_FIXTURES, GATE_QUESTION, gateFixture } from "./gate";
import { Choice, Panel } from "./Panel";

const CHANGE_OPTIONS = GATE_FIXTURES.map((fixture) => ({
  value: fixture.id,
  name: fixture.label,
  label: (
    <>
      <span className="sc-pick-name">{fixture.label}</span>
      <code className="sc-snip">
        {fixture.snippet.split("\n").map((line, index) => (
          <span key={index} data-focus={index === fixture.focusLine}>
            {line}
          </span>
        ))}
      </code>
    </>
  ),
}));

export function EdrGateSimulator() {
  const [id, setId] = useState(GATE_FIXTURES[0]!.id);
  const fixture = gateFixture(id);

  return (
    <Panel
      label="Try it: one decision, three changes"
      title={
        <>
          Pick a change. <mark>The check answers.</mark>
        </>
      }
      mascot={fixture.tone}
      className="sc-gate"
    >
      <div className="sc-rule">
        <span className="sc-label">decision</span>
        <span className="sc-mono">no-public-acl.md</span>
        <span className="sc-text">No public bucket ACL.</span>
      </div>
      <Choice legend="Pick a change" options={CHANGE_OPTIONS} value={id} onChange={setId} className="sc-picks" />
      <div className="sc-verdict" aria-live="polite">
        <div key={fixture.id} className="sc-verdict-body">
          <span className="sc-label">{GATE_QUESTION}</span>
          <Status tone={fixture.tone} />
          <p className="sc-verdict-text">{fixture.outcome}</p>
          <ul className="sc-why">
            {fixture.premises.map((premise) => (
              <li key={premise}>{premise}</li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}
