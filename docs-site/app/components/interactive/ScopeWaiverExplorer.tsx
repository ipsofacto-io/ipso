import { FileText } from "@phosphor-icons/react";
import { useState } from "react";

import { Choice, Panel } from "./Panel";
import { Tick } from "./parts";
import { SCOPE_NODES, WAIVER_UNTIL, depthOf, effectiveDecisions, scopeSentence, type ScopeLevel } from "./scope";

/** A scope and the narrower ones inside it. Scopes narrower than the picked file are dimmed. */
function Box({ at, depth, waiverOn }: { at: number; depth: number; waiverOn: boolean }) {
  const node = SCOPE_NODES[at];
  if (!node) return null;
  return (
    <div className="sc-box" data-out={at > depth} data-now={at === depth}>
      <span className="sc-box-head">
        <span className="sc-label">{node.level}</span> {node.name}
      </span>
      {node.decision ? <span className="sc-chip">{node.decision}</span> : <span className="sc-chip sc-chip-empty">No decision of its own.</span>}
      {node.level === "repo" && waiverOn ? <span className="sc-waiver sc-waiver-on">waiver until {WAIVER_UNTIL}</span> : null}
      {at === depth ? (
        <span key={node.file} className="sc-file">
          <FileText size={14} weight="bold" aria-hidden="true" />
          {node.file}
        </span>
      ) : null}
      <Box at={at + 1} depth={depth} waiverOn={waiverOn} />
    </div>
  );
}

const FILE_OPTIONS = SCOPE_NODES.map((node) => ({ value: node.level, label: node.file }));

export function ScopeWaiverExplorer() {
  const [level, setLevel] = useState<ScopeLevel>("path");
  const [waiverOn, setWaiverOn] = useState(false);
  const depth = depthOf(level);
  const file = SCOPE_NODES[depth]!.file;
  const effective = effectiveDecisions(level, waiverOn);
  const waived = effective.filter((row) => row.waived).length;

  return (
    <Panel
      label="Try it: scopes and a waiver"
      title={
        <>
          Pick a file. See <mark>what applies</mark>.
        </>
      }
      mascot={waived > 0 ? "needs-review" : "verified"}
      className="sc-scope-try"
    >
      <div className="sc-pickers">
        <Choice legend="Pick a file" options={FILE_OPTIONS} value={level} onChange={setLevel} />
        <button type="button" role="switch" aria-checked={waiverOn} className="sc-switch" onClick={() => setWaiverOn((value) => !value)}>
          <span className="sc-switch-track" aria-hidden="true">
            <span />
          </span>
          Waiver on &ldquo;Buckets are not public&rdquo; until {WAIVER_UNTIL}
        </button>
      </div>
      <div className="sc-scope">
        <Box at={0} depth={depth} waiverOn={waiverOn} />
        <div className="sc-inforce">
          <span className="sc-label">in force on {file}</span>
          {effective.map((row) => (
            <div key={row.level} className={row.waived ? "sc-dec sc-dec-waived" : "sc-dec"}>
              <Tick off={row.waived} />
              <span>
                {row.decision}
                {row.waived ? <em>waived until {WAIVER_UNTIL}</em> : null}
              </span>
              <small>{row.level}</small>
            </div>
          ))}
          <p className="sc-total">
            <b>{effective.length - waived}</b> {effective.length - waived === 1 ? "applies" : "apply"}
            {waived > 0 ? `, ${waived} waived` : ""}
          </p>
        </div>
      </div>
      <p className="sc-say" aria-live="polite">
        {scopeSentence(level, waiverOn)}
      </p>
    </Panel>
  );
}
