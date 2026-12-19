import { Status } from "../../brand/components/Status";
import { MONTHS, Tick, onAxis, shortDate } from "./parts";
import { QUICKSTART_STEPS } from "./quickstart";
import { Reveal, Scene, useShown, useStepIndex, type SceneStep } from "./Scene";

function PublicAcl() {
  return (
    <code className="sc-diff">
      + acl = &quot;<em>public-read</em>&quot;
    </code>
  );
}

function FloatMoney() {
  return (
    <code className="sc-diff">
      + var amount <em>float64</em>
    </code>
  );
}

const pipelineSteps: SceneStep[] = [
  { text: "The record states the decision: no public bucket ACL.", mascot: "idle" },
  { text: "ipso compile turns that record into a check.", mascot: "verifying" },
  { text: "On the pull request, the required check fails the change.", mascot: "rejected" },
  { text: "A hook on one laptop can stop an agent edit early. It is not the gate.", mascot: "rejected" },
];

export function PipelineScene() {
  return (
    <Scene label="Record, compiler, gate, and hook" title={<>The pull request check is <mark>the gate</mark>.</>} steps={pipelineSteps} className="sc-pipeline">
      <div className="sc-grid">
        <Reveal at={0} className="sc-card">
          <span className="sc-label">record</span>
          <span className="sc-mono">no-public-acl.md</span>
          <span className="sc-kv">
            <i>criticality</i> blocking
          </span>
          <span className="sc-kv">
            <i>mode</i> block
          </span>
          <span className="sc-text">No public bucket ACL.</span>
        </Reveal>
        <Reveal at={1} className="sc-arrow" />
        <Reveal at={1} className="sc-card">
          <span className="sc-label">check</span>
          <code className="sc-cmd">
            <b>$</b> ipso compile
          </code>
          <span className="sc-mono">.ipso/build/</span>
          <span className="sc-text">Deny a public-read ACL.</span>
        </Reveal>
        <Reveal at={2} className="sc-arrow" />
        <Reveal at={2} className="sc-card">
          <span className="sc-label">pull request</span>
          <PublicAcl />
          <span className="sc-kv">
            <i>required</i> ipso check plan
          </span>
          <Reveal at={2} className="sc-stamp">
            <Status tone="rejected" />
          </Reveal>
          <Reveal at={3} className="sc-badge">
            authoritative
          </Reveal>
        </Reveal>
        <Reveal at={3} className="sc-link">
          <span>early check</span>
        </Reveal>
        <Reveal at={3} className="sc-card sc-aside">
          <span className="sc-label">hook · one laptop</span>
          <span className="sc-text">Checks an agent&apos;s edit before it is written.</span>
          <span className="sc-tag">advisory</span>
        </Reveal>
      </div>
    </Scene>
  );
}

interface RecordRowProps {
  at: number;
  knownStep: number;
  title: string;
  knownAt: string;
  validFrom: string;
  keptStep?: number;
}

function RecordRow({ at, knownStep, title, knownAt, validFrom, keptStep }: RecordRowProps) {
  return (
    <Reveal at={at} className="sc-tl-row">
      <div className="sc-tl-name">
        <span className="sc-tl-title">{title}</span>
        <Reveal at={knownStep} className="sc-tl-meta">
          known {shortDate(knownAt)}
        </Reveal>
      </div>
      <div className="sc-tl-track">
        <Reveal at={at} className={`sc-tl-valid ${onAxis(validFrom)}`}>
          <span className="sc-tl-from">valid from&nbsp;</span>
          {shortDate(validFrom)}
        </Reveal>
        <Reveal at={knownStep} className={`sc-tl-known ${onAxis(knownAt)}`} />
      </div>
      {keptStep === undefined ? null : (
        <Reveal at={keptStep} className="sc-tl-ring">
          <span>unchanged</span>
        </Reveal>
      )}
    </Reveal>
  );
}

const timelineSteps: SceneStep[] = [
  { text: "Valid time is when the decision is in force: from 1 March.", mascot: "idle" },
  { text: "Known time is when it was recorded: 15 January.", mascot: "verifying" },
  { text: "On 1 September a superseding decision is recorded. It is a new row.", mascot: "verifying" },
  { text: "The first row is not rewritten. What was known in January stays.", mascot: "verified" },
];

export function TimelineScene() {
  return (
    <Scene label="Valid time and known time" title={<>Every decision has <mark>two dates</mark>.</>} steps={timelineSteps} className="sc-timeline">
      <div className="sc-tl">
        <div className="sc-tl-head">
          <span className="sc-label">2026</span>
          <div className="sc-tl-axis">
            {MONTHS.map((month) => (
              <span key={month}>{month}</span>
            ))}
          </div>
        </div>
        <RecordRow at={0} knownStep={1} title="No public buckets" knownAt="2026-01-15" validFrom="2026-03-01" keptStep={3} />
        <RecordRow at={2} knownStep={2} title="No public buckets, including website hosting" knownAt="2026-09-01" validFrom="2026-09-01" />
        <div className="sc-legend">
          <span>
            <i className="sc-key-known" /> known time
          </span>
          <span>
            <i className="sc-key-valid" /> valid time
          </span>
        </div>
      </div>
    </Scene>
  );
}

function WaivableDecision() {
  const waived = useShown(4);
  return (
    <Reveal at={2} className={waived ? "sc-dec sc-dec-waived" : "sc-dec"}>
      <Tick off={waived} />
      <span>
        Buckets are not public.
        {waived ? <em>waived until 1 Jul</em> : null}
      </span>
      <small>repo</small>
    </Reveal>
  );
}

function InForceTotal() {
  const index = useStepIndex();
  const count = index >= 3 ? 3 : index >= 2 ? 2 : 1;
  const inForce = index >= 4 ? count - 1 : count;
  return (
    <p className="sc-total">
      <b>{inForce}</b> in force{index >= 4 ? ", 1 waived" : ""}
    </p>
  );
}

const scopeSteps: SceneStep[] = [
  { text: "The org decision applies to everything underneath it.", mascot: "idle" },
  { text: "The platform domain adds nothing. The org decision still applies.", mascot: "idle" },
  { text: "The payments repo adds a decision of its own.", mascot: "idle" },
  { text: "The internal/ path adds one more and erases nothing above it.", mascot: "verified" },
  { text: "A waiver pauses one decision until 1 July. The other two stay in force.", mascot: "needs-review" },
];

export function ScopeScene() {
  return (
    <Scene label="Organisation, domain, repository, path, and a waiver" title={<>A narrower scope <mark>adds</mark>. It never erases.</>} steps={scopeSteps} className="sc-scopes">
      <div className="sc-scope">
        <Reveal at={0} className="sc-box">
          <span className="sc-box-head">
            <span className="sc-label">org</span> acme
          </span>
          <span className="sc-chip">New datastores are PostgreSQL.</span>
          <Reveal at={1} className="sc-box">
            <span className="sc-box-head">
              <span className="sc-label">domain</span> platform
            </span>
            <span className="sc-chip sc-chip-empty">No decision of its own.</span>
            <Reveal at={2} className="sc-box">
              <span className="sc-box-head">
                <span className="sc-label">repo</span> payments
              </span>
              <span className="sc-chip">Buckets are not public.</span>
              <Reveal at={4} className="sc-waiver">
                waiver until 1 Jul
              </Reveal>
              <Reveal at={3} className="sc-box">
                <span className="sc-box-head">
                  <span className="sc-label">path</span> internal/
                </span>
                <span className="sc-chip">No cross-service import.</span>
              </Reveal>
            </Reveal>
          </Reveal>
        </Reveal>
        <div className="sc-inforce">
          <span className="sc-label">in force on internal/ledger.go</span>
          <Reveal at={0} className="sc-dec">
            <Tick />
            <span>New datastores are PostgreSQL.</span>
            <small>org</small>
          </Reveal>
          <WaivableDecision />
          <Reveal at={3} className="sc-dec">
            <Tick />
            <span>No cross-service import.</span>
            <small>path</small>
          </Reveal>
          <InForceTotal />
        </div>
      </div>
    </Scene>
  );
}

const hookSteps: SceneStep[] = [
  { text: "An agent is about to write float64 into services/pay.go.", mascot: "idle" },
  { text: "PreToolUse asks ipso before the tool writes the file.", mascot: "verifying" },
  { text: "With mode: block, the edit is denied. Nothing is written.", mascot: "rejected" },
  { text: "With mode: warn, a person is asked, where the agent can ask.", mascot: "needs-review" },
  { text: "The hook is one laptop. Plan and tree engines on the PR stay the merge gate.", mascot: "verifying" },
];

export function HookScene() {
  return (
    <Scene label="An edit is checked before the tool runs" title={<>The hook asks <mark>before the write</mark>.</>} steps={hookSteps} className="sc-hooks">
      <div className="sc-hook">
        <Reveal at={0} className="sc-bubble">
          <span className="sc-who">agent · Write</span>
          <span className="sc-mono">services/pay.go</span>
          <FloatMoney />
        </Reveal>
        <Reveal at={1} className="sc-arrow sc-arrow-y" />
        <Reveal at={1} className="sc-card sc-hook-card">
          <span className="sc-label">hook</span>
          <span className="sc-mono">PreToolUse</span>
          <span className="sc-text">ipso checks the edit on this laptop.</span>
        </Reveal>
        <div className="sc-fork">
          <div className="sc-branch">
            <Reveal at={2} className="sc-arrow sc-arrow-y" />
            <Reveal at={2} className="sc-card sc-outcome">
              <span className="sc-label">mode: block</span>
              <Status tone="rejected">Edit denied</Status>
            </Reveal>
          </div>
          <div className="sc-branch">
            <Reveal at={3} className="sc-arrow sc-arrow-y" />
            <Reveal at={3} className="sc-card sc-outcome">
              <span className="sc-label">mode: warn</span>
              <Status tone="needs-review">Asks a person</Status>
            </Reveal>
          </div>
        </div>
        <Reveal at={4} className="sc-gatebar">
          <span className="sc-label">later, on the pull request</span>
          <span className="sc-mono">plan · tree engines</span>
          <span className="sc-badge">merge gate</span>
        </Reveal>
      </div>
    </Scene>
  );
}

const terminalLines = [
  QUICKSTART_STEPS[0]!,
  QUICKSTART_STEPS[1]!,
  { command: "# create docs/decisions/money-is-int64.md", output: "sample EDR (copy from the page)" },
  QUICKSTART_STEPS[2]!,
];

const terminalSteps: SceneStep[] = [
  { text: "Install the CLI.", mascot: "idle" },
  { text: "ipso init writes .ipso/config.yaml.", mascot: "idle" },
  { text: "Create the sample EDR from the page under docs/decisions/.", mascot: "idle" },
  { text: "ipso check validates those files. It does not run the engines.", mascot: "verified" },
];

function TerminalLine({ at, command, output, ok }: { at: number; command: string; output: string; ok: boolean }) {
  const index = useStepIndex();
  return (
    <Reveal at={at} className="sc-term-line">
      <span className="sc-term-cmd">
        <span className="sc-prompt">$ </span>
        <span className="sc-typed">{command}</span>
        {index === at ? <span className="sc-term-caret" /> : null}
      </span>
      <span className="sc-term-out" data-ok={ok}>
        {ok ? <Tick /> : null}
        {output}
      </span>
    </Reveal>
  );
}

export function TerminalScene() {
  return (
    <Scene label="Install, init, and check" title={<>From install to <mark>ipso check</mark>.</>} steps={terminalSteps} className="sc-terminal">
      <div className="sc-term">
        <div className="sc-term-bar">
          <i />
          <i />
          <i />
          <span>shell</span>
          <img src="/tools/go.svg" alt="" width="38" height="15" />
          <span>Go install</span>
        </div>
        <div className="sc-term-body">
          {terminalLines.map((line, lineIndex) => (
            <TerminalLine key={line.command} at={lineIndex} command={line.command} output={line.output} ok={lineIndex === terminalLines.length - 1} />
          ))}
        </div>
      </div>
    </Scene>
  );
}
