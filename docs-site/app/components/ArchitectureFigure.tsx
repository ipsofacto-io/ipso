import { useId } from "react";
import { Wordmark } from "../brand";
import "./architecture-figure.css";

const symbols = {
  decision: (
    <>
      <path d="M10 4h15l10 10v22a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" />
      <path d="M25 4v7q0 3 3 3h7M13 15h5M13 22h11M13 29h6" fill="none" />
      <circle cx="33" cy="32" r="9" fill="var(--fucsia)" stroke="none" />
      <path d="m29 32 3 3 5-6" fill="none" stroke="var(--on-fucsia)" />
    </>
  ),
  files: (
    <>
      <path d="M3 33V11q0-4 4-4h9l5 5h14q4 0 4 4v17q0 4-4 4H7q-4 0-4-4Z" />
      <path d="M3 34 6 20q.5-3 4-3h28q4 0 3 4l-3 13q-.5 3-4 3H7q-4 0-4-3Z" />
      <path d="m17 24-4 3 3 3m12-6 3 3-4 3m-3-8-4 10" fill="none" stroke="var(--fucsia)" />
    </>
  ),
  laptop: (
    <>
      <rect x="5" y="7" width="34" height="25" rx="3" />
      <path d="M2 32h14l2 2h8l2-2h14q-1 6-6 6H8q-5 0-6-6Z" />
      <path d="m13 15 5 5-5 5m9 0h8" stroke="var(--menta-strong)" fill="none" />
    </>
  ),
  merge: (
    <>
      <path d="M12 10v24m20-22v2c0 11-20 3-20 16" fill="none" />
      <circle cx="12" cy="8" r="5" />
      <circle cx="12" cy="35" r="5" />
      <circle cx="32" cy="12" r="10" fill="var(--menta-strong)" stroke="none" />
      <path d="m27.5 12 3 3.5 6-7" fill="none" stroke="var(--surface-raised)" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="5" width="36" height="14" rx="4" />
      <rect x="4" y="25" width="36" height="14" rx="4" />
      <path d="M11 12h8m-8 20h8" />
      <path d="M32 12h.1M32 32h.1" stroke="var(--fucsia)" strokeWidth="4.5" />
    </>
  ),
  model: (
    <>
      <path d="M21 4c2 13 5 16 18 18-13 2-16 5-18 18-2-13-5-16-18-18C16 20 19 17 21 4Z" />
      <path d="M36 3v9m-4.5-4.5h9M7 32v6m-3-3h6" stroke="var(--fucsia)" />
    </>
  ),
  globe: (
    <>
      <circle cx="22" cy="22" r="18" />
      <ellipse cx="22" cy="22" rx="8" ry="18" fill="none" />
      <path d="M5.5 15h33m-33 14h33" />
      <circle cx="30" cy="15" r="4" stroke="var(--surface-raised)" fill="var(--fucsia)" />
    </>
  ),
};

function Landmark({ icon, title, detail }: { icon: keyof typeof symbols; title: string; detail: string }) {
  const id = useId();
  return (
    <div className="arch-landmark">
      <svg
        viewBox="0 0 44 44"
        aria-hidden="true"
        focusable="false"
        fill={`url(#${id})`}
        stroke="var(--ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <linearGradient id={id} x2=".35" y2="1">
          <stop stopColor="var(--surface-raised)" />
          <stop offset="1" stopColor="var(--arch-tint)" />
        </linearGradient>
        {symbols[icon]}
      </svg>
      <div>
        <strong>{title}</strong>
        {detail}
      </div>
    </div>
  );
}

// The strokes stretch between the labels. The junctions stay on the quarter lines.
function Fork({ direction }: { direction: "in" | "out" }) {
  return (
    <div className={`arch-fork arch-${direction}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
        <path className="arch-horizontal" d="M0 25H14C50 25 38 50 70 50H100M0 75H14C50 75 38 50 70 50" />
        <path className="arch-vertical" d="M25 0V16C25 46 50 29 50 66V100M75 0V16C75 46 50 29 50 66" />
      </svg>
      <span />
    </div>
  );
}

export function ArchitectureFigure() {
  return (
    <figure className="architecture-figure">
      <figcaption>The same CLI checks files offline on your machine or on a CI runner.</figcaption>
      <div className="arch-run">
        <div className="arch-pair">
          <Landmark icon="decision" title="Decisions" detail="EDRs and the rules they reference" />
          <Landmark icon="files" title="Files to check" detail="Code, templates or reports" />
        </div>
        <Fork direction="in" />
        <div className="arch-junction">
          <div className="arch-cli">
            <Wordmark height={36} />
            CLI
          </div>
        </div>
        <Fork direction="out" />
        <div className="arch-pair arch-verdicts">
          <Landmark icon="laptop" title="Your machine" detail="See the verdict in your terminal." />
          <Landmark icon="merge" title="CI runner" detail="A failed job blocks a merge only if required." />
        </div>
      </div>
      <div className="arch-boundary">Optional network calls</div>
      <div className="arch-network">
        <Landmark icon="server" title="Control plane" detail="Propose decisions or fetch approved checks." />
        <Landmark
          icon="model"
          title="Model endpoint"
          detail="Send redacted input for review, directly or via the control plane."
        />
        <Landmark icon="globe" title="Public URL" detail="Check an assumption with an HTTPS request." />
      </div>
    </figure>
  );
}
