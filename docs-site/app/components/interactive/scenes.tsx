import { stepClass, StepScene } from "./StepScene";

const pipeline = [
  "The record states the decision.",
  "The compiler turns that record into a check.",
  "The gate fails the change when the check blocks.",
  "A hook on one laptop is not the gate.",
];

const timeline = [
  "Valid time is when the decision is in force.",
  "Known time is when that fact was recorded.",
  "A later record does not change what was known earlier.",
  "The past row stays.",
];

const scope = [
  "An organisation decision applies underneath it.",
  "A domain decision adds to it.",
  "A repository decision adds again.",
  "A path decision adds again and erases nothing above it.",
  "A waiver on one decision leaves the others in force.",
];

const hook = [
  "An edit is about to run.",
  "PreToolUse asks ipso before the tool writes.",
  "A block denies the edit.",
  "A warn asks a person where the agent can ask.",
  "The pull request check remains the gate.",
];

const terminal = [
  "Install the CLI.",
  "ipso init writes .ipso/config.yaml.",
  "Decision files live under docs/decisions/.",
  "ipso check validates those files and does not run the engines.",
];

function Box({ step, x, y, width, height, label }: { step: number; x: number; y: number; width: number; height: number; label: string }) {
  return (
    <g className={stepClass(step)}>
      <rect rx="8" ry="8" x={x} y={y} width={width} height={height} />
      <text x={x + width / 2} y={y + height / 2 + 4} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

export function PipelineScene() {
  return (
    <StepScene label="Record, compiler, gate, and hook" steps={pipeline}>
      <svg className="docs-scene-svg" viewBox="0 0 640 96">
        <Box step={0} x={8} y={28} width={120} height={40} label="Record" />
        <path d="M128 48 H156" />
        <Box step={1} x={156} y={28} width={130} height={40} label="Compiler" />
        <path d="M286 48 H314" />
        <Box step={2} x={314} y={28} width={110} height={40} label="Gate" />
        <path d="M424 48 H452" />
        <Box step={3} x={452} y={28} width={176} height={40} label="Hook warns" />
      </svg>
    </StepScene>
  );
}

export function TimelineScene() {
  return (
    <StepScene label="Valid time and known time" steps={timeline}>
      <svg className="docs-scene-svg" viewBox="0 0 640 120">
        <g className={stepClass(0)}>
          <text x="8" y="36">valid time</text>
          <path d="M120 32 H620" />
          <circle cx="220" cy="32" r="7" />
          <text x="236" y="36">in force</text>
        </g>
        <g className={stepClass(1)}>
          <text x="8" y="84">known time</text>
          <path d="M120 80 H620" />
          <circle cx="280" cy="80" r="7" />
          <text x="296" y="84">recorded</text>
        </g>
        <g className={stepClass(2)}>
          <circle cx="460" cy="80" r="7" />
          <text x="476" y="84">later</text>
        </g>
        <circle className={`${stepClass(3)} docs-node-ring`} cx="280" cy="80" r="12" />
      </svg>
    </StepScene>
  );
}

export function ScopeScene() {
  return (
    <StepScene label="Organisation, domain, repository, path, and a waiver" steps={scope}>
      <svg className="docs-scene-svg" viewBox="0 0 420 196">
        <Box step={0} x={130} y={8} width={160} height={28} label="org" />
        <path d="M210 36 V44" />
        <Box step={1} x={110} y={44} width={200} height={28} label="domain" />
        <path d="M210 72 V80" />
        <Box step={2} x={90} y={80} width={240} height={28} label="repo" />
        <path d="M210 108 V116" />
        <Box step={3} x={70} y={116} width={280} height={28} label="path" />
        <Box step={4} x={250} y={156} width={140} height={28} label="waiver" />
      </svg>
    </StepScene>
  );
}

export function HookScene() {
  return (
    <StepScene label="An edit is checked before the tool runs" steps={hook}>
      <svg className="docs-scene-svg" viewBox="0 0 700 96">
        <Box step={0} x={8} y={28} width={100} height={40} label="Edit" />
        <path d="M108 48 H128" />
        <Box step={1} x={128} y={28} width={140} height={40} label="PreToolUse" />
        <path d="M268 48 H288" />
        <Box step={2} x={288} y={28} width={100} height={40} label="Block" />
        <path d="M388 48 H408" />
        <Box step={3} x={408} y={28} width={100} height={40} label="Warn" />
        <path d="M508 48 H528" />
        <Box step={4} x={528} y={28} width={160} height={40} label="Pull request" />
      </svg>
    </StepScene>
  );
}

export function TerminalScene() {
  const lines = [
    { step: 0, command: "brew install ipsofacto-io/tap/ipso" },
    { step: 1, command: "ipso init" },
    { step: 2, command: "ls docs/decisions" },
    { step: 3, command: "ipso check" },
  ];
  return (
    <StepScene label="Install, init, and check" steps={terminal}>
      <div className="docs-code docs-term">
        <div className="docs-code-bar">
          <span className="docs-term-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="docs-code-title">Shell</span>
          <span className="docs-code-side" />
        </div>
        <pre>
          <code>
            {lines.map((line, lineIndex) => (
              <span key={line.command} className={`docs-code-line ${stepClass(line.step)}`}>
                {lineIndex > 0 ? "\n" : null}
                <span className="docs-term-prompt">$ </span>
                {line.command}
                {line.step === 3 ? <span className="docs-term-caret" /> : null}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </StepScene>
  );
}
