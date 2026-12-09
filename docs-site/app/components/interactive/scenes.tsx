import type { ReactNode } from "react";

export function PipelineScene() {
  return (
    <svg className="docs-scene-svg" viewBox="0 0 420 88" role="img" aria-label="A record passes through the compiler to the gate">
      <rect x="8" y="24" width="100" height="40" />
      <text x="58" y="48" textAnchor="middle">Record</text>
      <path className="docs-scene-flow" d="M108 44 H150" />
      <rect x="150" y="24" width="110" height="40" />
      <text x="205" y="48" textAnchor="middle">Compiler</text>
      <path className="docs-scene-flow" d="M260 44 H302" />
      <rect x="302" y="24" width="100" height="40" />
      <text x="352" y="48" textAnchor="middle">Gate</text>
    </svg>
  );
}

export function TimelineScene() {
  return (
    <svg className="docs-scene-svg" viewBox="0 0 420 88" role="img" aria-label="Two timelines, valid time and known time">
      <text x="8" y="28">valid_at</text>
      <path d="M90 24 H400" />
      <circle className="docs-scene-flow" cx="180" cy="24" r="6" />
      <text x="8" y="68">known_at</text>
      <path d="M90 64 H400" />
      <circle className="docs-scene-flow" cx="280" cy="64" r="6" />
    </svg>
  );
}

export function ScopeScene() {
  return (
    <svg className="docs-scene-svg" viewBox="0 0 420 120" role="img" aria-label="Scopes from the organisation down to a path">
      <rect x="140" y="8" width="140" height="22" />
      <text x="210" y="24" textAnchor="middle">org</text>
      <rect x="120" y="40" width="180" height="22" />
      <text x="210" y="56" textAnchor="middle">team</text>
      <rect x="100" y="72" width="220" height="22" />
      <text x="210" y="88" textAnchor="middle">repo</text>
      <path className="docs-scene-flow" d="M210 30 V40 M210 62 V72" />
    </svg>
  );
}

export function HookScene() {
  return (
    <svg className="docs-scene-svg" viewBox="0 0 420 88" role="img" aria-label="An edit is checked before the tool runs">
      <rect x="8" y="24" width="110" height="40" />
      <text x="63" y="48" textAnchor="middle">Edit</text>
      <path className="docs-scene-flow" d="M118 44 H160" />
      <rect x="160" y="24" width="110" height="40" />
      <text x="215" y="48" textAnchor="middle">PreToolUse</text>
      <path className="docs-scene-flow" d="M270 44 H312" />
      <rect x="312" y="24" width="96" height="40" />
      <text x="360" y="48" textAnchor="middle">Allow</text>
    </svg>
  );
}

export function TerminalScene() {
  return (
    <svg className="docs-scene-svg" viewBox="0 0 420 88" role="img" aria-label="Three commands: install, init, and check">
      <rect x="8" y="8" width="404" height="72" />
      <text x="20" y="32">$ brew install ipsofacto-io/tap/ipso</text>
      <text x="20" y="52">$ ipso init</text>
      <text x="20" y="70">$ ipso check</text>
    </svg>
  );
}

export function SceneFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="docs-scene" aria-label={label}>
      {children}
    </figure>
  );
}
