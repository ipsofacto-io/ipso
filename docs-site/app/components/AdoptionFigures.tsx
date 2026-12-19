import { useId } from "react";
import "./adoption-figures.css";

const icons = {
  calendar: (
    <>
      <rect x="5" y="8" width="34" height="31" rx="5" />
      <path d="M5 17h34M14 4v8m16-8v8" />
      <path d="M13 24h3m5 0h3m5 0h2m-18 7h3m5 0h3" stroke="var(--fucsia)" />
    </>
  ),
  pen: (
    <>
      <path d="m5 39 4-12L30 6a5.7 5.7 0 0 1 8 8L17 35Z" />
      <path d="m26 10 8 8M9 27l8 8M5 39l7-7" />
      <path d="M24 38h15" stroke="var(--fucsia)" />
    </>
  ),
  rule: (
    <>
      <path d="M10 3h16l10 10v24q0 4-4 4H10q-4 0-4-4V7q0-4 4-4Z" />
      <path d="M26 3v7q0 3 3 3h7" fill="none" />
      <path d="m15 22-4 4 4 4m12-8 4 4-4 4m-4-11-4 14" fill="none" stroke="var(--rosa)" />
    </>
  ),
  records: (
    <>
      <rect x="11" y="4" width="24" height="30" rx="4" />
      <rect x="4" y="10" width="24" height="30" rx="4" />
      <path d="M10 18h12m-12 7h8m-8 7h5" />
      <circle cx="32" cy="31" r="10" fill="var(--fucsia)" stroke="none" />
      <path d="m27 31 3.5 3.5 6-7" fill="none" stroke="var(--on-fucsia)" />
    </>
  ),
  build: (
    <>
      <path d="M3 34V10q0-4 4-4h9l5 5h14q4 0 4 4v18q0 4-4 4H7q-4 0-4-3Z" />
      <path d="M7 21V14h26v7" fill="var(--rosa)" />
      <path d="m3 34 3-14q.5-3 4-3h29q3 0 2.5 3L38 34q-.5 3-4 3H7q-4 0-4-3Z" />
      <path d="m17 24-4 3 3 3m12-6 3 3-4 3m-3-8-4 10" fill="none" stroke="var(--rosa)" />
    </>
  ),
  source: (
    <>
      <rect x="3" y="6" width="38" height="32" rx="5" />
      <path d="M3 15h38M10 10.5h.1m5 0h.1" />
      <path d="m16 23-4 4 4 4m12-8 4 4-4 4m-4-10-4 12" stroke="var(--fucsia)" fill="none" />
    </>
  ),
  inspect: (
    <>
      <path d="m28 32 8 8a3 3 0 0 0 4-4l-8-8" />
      <circle cx="19" cy="19" r="15" />
      <path d="M11 19h4l3-7 3 14 3-7h3" stroke="var(--menta-strong)" fill="none" />
    </>
  ),
  job: (
    <>
      <rect x="3" y="5" width="38" height="29" rx="4" />
      <path d="M16 40h12m-6-6v6" stroke="var(--ink)" />
      <path d="m18 13 10 6.5L18 26Z" fill="var(--rosa)" stroke="var(--rosa)" />
    </>
  ),
  report: (
    <>
      <rect x="7" y="6" width="30" height="35" rx="4" />
      <rect x="15" y="3" width="14" height="8" rx="3" />
      <path d="M14 19h16m-16 7h11" />
      <path d="M14 33h16" stroke="var(--carminio)" strokeDasharray="2 5" />
    </>
  ),
  locked: (
    <>
      <path d="M10 10v22m20-22c0 12-20 6-20 19" fill="none" />
      <circle cx="10" cy="7" r="4" />
      <circle cx="10" cy="36" r="4" />
      <circle cx="30" cy="7" r="4" />
      <path d="M26 29v-4a5 5 0 0 1 10 0v4" fill="none" />
      <rect x="22" y="27" width="18" height="14" rx="3" fill="var(--carminio)" stroke="none" />
      <path d="M31 33v3" stroke="var(--on-carminio)" />
    </>
  ),
};

function Icon({ name }: { name: keyof typeof icons }) {
  const id = useId();
  return (
    <svg
      className={`adopt-icon adopt-${name}`}
      viewBox="0 0 44 44"
      aria-hidden="true"
      focusable="false"
      fill={`url(#${id})`}
      stroke="var(--ink)"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <linearGradient id={id} x2=".35" y2="1">
        <stop stopColor="var(--icon-top)" />
        <stop offset="1" stopColor="var(--icon-base)" />
      </linearGradient>
      {icons[name]}
    </svg>
  );
}

export function DecisionFigure() {
  return (
    <figure className="adoption-figure">
      <figcaption>How the service boundary EDR points to its rule.</figcaption>
      <div className="adopt-map edr-sheet">
        <div className="edr-name">0001-service-import-boundaries.md</div>
        <div className="edr-fields">
          <span>owner: team:platform</span>
          <span>review_by: 2027-12-14</span>
        </div>
        <div className="edr-note edr-metadata">
          <Icon name="calendar" />
          <div>
            <strong>Metadata</strong>
            <span>Who owns the decision and when to review it.</span>
          </div>
        </div>
        <div className="edr-ref">
          <strong>checks[].ref</strong>
          <span>rules/depcruise.json</span>
        </div>
        <div className="edr-note edr-external">
          <Icon name="rule" />
          <div>
            <strong>External rule</strong>
            Checks imports between services.
          </div>
        </div>
        <div className="edr-reason">Billing can change its ledger without breaking Orders.</div>
        <div className="edr-note edr-rationale">
          <Icon name="pen" />
          <div>
            <strong>Rationale</strong>
            <span>Why the team chose this boundary.</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

export function CompilerFigure() {
  return (
    <figure className="adoption-figure" id="prepare-and-evaluate">
      <figcaption>Prepare the checks first. The files to evaluate enter only at the last step.</figcaption>
      <div className="adopt-map compile-route">
        <div className="compile-validate">
          <Icon name="records" />
          <strong>ipso check</strong>
          Validate all EDRs
        </div>
        <div className="compile-input">EDRs in force + rules</div>
        <div className="compile-prepare">
          <Icon name="build" />
          <strong>ipso compile</strong>
          <span>Writes <samp>.ipso/build/</samp></span>
        </div>
        <div className="compile-files">
          <Icon name="source" />
          <strong>Code, template or plan</strong>
        </div>
        <div className="compile-evaluate">
          <Icon name="inspect" />
          <strong>ipso check &lt;engine&gt;</strong>
          Evaluate the input
        </div>
      </div>
    </figure>
  );
}

export function CiFigure() {
  return (
    <figure className="adoption-figure">
      <figcaption>Two ways a required check can fail on a pull request.</figcaption>
      <div className="adopt-map ci-routes">
        <div className="ci-lane">
          <div>
            <Icon name="source" />
            <strong>Repository</strong>
          </div>
          <span className="ci-input">Source files</span>
          <div>
            <Icon name="inspect" />
            <strong>ipso check semgrep</strong>
            <span className="ci-failure">Blocking finding</span>
          </div>
        </div>
        <div className="ci-lane">
          <div>
            <Icon name="job" />
            <strong>External job</strong>
          </div>
          <span className="ci-input">Report for SHA</span>
          <div>
            <Icon name="report" />
            <strong>ipso check ci</strong>
            <span className="ci-failure">Job missing</span>
          </div>
        </div>
        <div className="ci-failures" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path d="M0 25H26Q50 25 50 35V65Q50 75 26 75H0M50 50H100" />
          </svg>
        </div>
        <div className="ci-gate">
          <Icon name="locked" />
          <div>
            <strong>Merge blocked</strong>
            Only if the repository requires the failing check.
          </div>
        </div>
      </div>
    </figure>
  );
}
