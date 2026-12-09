import { useState } from "react";

import { DocsCode } from "../../blocks/code-block";
import { DecisionReceipt } from "../../brand";
import { GATE_FINGERPRINT, GATE_FIXTURES, GATE_SIGNATURE, gateFixture } from "./gate";

export function EdrGateSimulator() {
  const [id, setId] = useState(GATE_FIXTURES[0]!.id);
  const fixture = gateFixture(id);

  return (
    <section className="docs-sim" aria-label="EDR gate simulator">
      <div className="docs-sim-controls" role="group" aria-label="Snippet">
        {GATE_FIXTURES.map((item) => (
          <button type="button" key={item.id} aria-pressed={item.id === id} onClick={() => setId(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <DocsCode lang="hcl" source={fixture.snippet} />
      <DecisionReceipt
        id="01J0DEMO000000000000000000"
        question={fixture.question}
        premises={fixture.premises}
        status={fixture.tone}
        outcome={fixture.outcome}
        fingerprint={GATE_FINGERPRINT}
        signature={GATE_SIGNATURE}
        meta="fixture · 2026-03-01T00:00:00Z"
      />
    </section>
  );
}
