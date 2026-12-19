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

export function SemgrepMark() {
  return (
    <svg className="adopt-mark" viewBox="0 0 512 512" aria-hidden="true" focusable="false">
      <g fill="none">
        <path fill="#13bf95" d="M412 151.864c55.228 0 100 46.623 100 104.136s-44.772 104.136-100 104.136S312 313.512 312 256c.001-23.696 7.763-46.684 22.004-65.166 5.795 6.937 7.891 11.045 13.996 21.429h3.5c-3.092-7.952-7.639-15.688-13.764-25.993 18.961-21.9 45.948-34.403 74.264-34.406m0 45.82c-30.928 0-56 26.109-56 58.316s25.072 58.316 56 58.316 56-26.109 56-58.316-25.072-58.316-56-58.316" />
        <path fill="#13bf95" d="M256 151.864c-55.228 0-100 46.624-100 104.136.008 23.683 7.768 46.655 22 65.127.042-.054.07-.096.111-.15l.037.049a104 104 0 0 0 2.788-3.846c4.197-5.723 7.1-10.522 9.927-17.785.254-.579.512-1.156.756-1.741H195c-.724 3.111-1.74 6.161-2.994 9.252-2.795 6.243-6.27 12.891-9.801 18.859-.057.096-.101.18-.158.276 18.941 21.702 45.792 34.081 73.953 34.095 28.161-.014 55.012-12.393 73.953-34.095-.057-.096-.101-.18-.158-.276-3.531-5.968-7.006-12.616-9.801-18.859-1.254-3.091-2.27-6.141-2.994-9.252h3.381c.244.585.502 1.162.756 1.741 2.827 7.263 5.73 12.062 9.927 17.785a104 104 0 0 0 2.788 3.846l.037-.049c.041.054.069.096.111.15 14.232-18.472 21.992-41.444 22-65.127 0-57.512-44.772-104.136-100-104.136m0 45.82c30.928 0 56 26.109 56 58.316s-25.072 58.316-56 58.316-56-26.109-56-58.316q0-1.509.072-3c1.5-30.812 25.967-55.316 55.928-55.316" />
        <path fill="#13bf95" d="M100 151.864C44.772 151.864 0 198.487 0 256s44.772 104.136 100 104.136S200 313.512 200 256c-.001-23.696-7.763-46.684-22.004-65.166-5.795 6.937-7.891 11.045-13.996 21.429h-3.5c3.092-7.952 7.639-15.688 13.764-25.993-18.961-21.9-45.948-34.403-74.264-34.406m0 45.82c30.928 0 56 26.109 56 58.316s-25.072 58.316-56 58.316S44 288.207 44 256s25.072-58.316 56-58.316" />
      </g>
    </svg>
  );
}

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
            <SemgrepMark />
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
