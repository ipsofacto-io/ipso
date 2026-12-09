import { useState } from "react";

import { KNOWN_AT, VALID_AT, auditAnswers, type KnownAt, type ValidAt } from "./bitemporal";

export function BitemporalScrubber() {
  const [validAt, setValidAt] = useState<ValidAt>("2026-04-01");
  const [knownAt, setKnownAt] = useState<KnownAt>("2026-06-01");
  const answers = auditAnswers(validAt, knownAt);

  return (
    <section className="docs-scrub" aria-label="Bitemporal scrubber">
      <div className="docs-scrub-axes">
        <fieldset>
          <legend>valid_at</legend>
          {VALID_AT.map((value) => (
            <label key={value}>
              <input type="radio" name="valid-at" value={value} checked={validAt === value} onChange={() => setValidAt(value)} />
              {value}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>known_at</legend>
          {KNOWN_AT.map((value) => (
            <label key={value}>
              <input type="radio" name="known-at" value={value} checked={knownAt === value} onChange={() => setKnownAt(value)} />
              {value}
            </label>
          ))}
        </fieldset>
      </div>
      <dl>
        <dt>Q1. In force at this valid time, as known then</dt>
        <dd>{answers.q1}</dd>
        <dt>Q2. What was believed then, compared with later</dt>
        <dd>{answers.q2}</dd>
        <dt>Q3. In force at a merge on this valid time</dt>
        <dd>{answers.q3}</dd>
        <dt>Q4. Supersession history</dt>
        <dd>{answers.q4}</dd>
        <dt>Q5. Waivers as known then</dt>
        <dd>{answers.q5}</dd>
      </dl>
    </section>
  );
}
