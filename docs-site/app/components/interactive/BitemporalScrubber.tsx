import { useState, type ReactNode } from "react";

import { FIRST, KNOWN_AT, LATER, VALID_AT, WAIVER, auditAnswers, readAt, type KnownAt, type ValidAt } from "./bitemporal";
import { Choice, Panel } from "./Panel";
import { MONTHS, onAxis, shortDate } from "./parts";

/** The two dates the reader picked, drawn as lines through every row. */
function Lines({ validAt, knownAt }: { validAt: string; knownAt: string }) {
  return (
    <>
      <span className={`sc-bt-line ${onAxis(validAt)}`} data-kind="valid" />
      <span className={`sc-bt-line ${onAxis(knownAt)}`} data-kind="known" />
    </>
  );
}

function Flag({ kind, label, at }: { kind: "valid" | "known"; label: string; at: string }) {
  return (
    <div className="sc-tl-row sc-bt-marker" data-kind={kind}>
      <span className="sc-label">{label}</span>
      <div className="sc-bt-rail">
        <span className={`sc-bt-flag ${onAxis(at)}`} data-flip={at >= "2026-11-01"}>
          {shortDate(at)}
        </span>
      </div>
    </div>
  );
}

interface FactProps {
  title: string;
  recorded: string;
  knownAt: string;
  validAt: string;
  hit: string | null;
  children: ReactNode;
}

function Fact({ title, recorded, knownAt, validAt, hit, children }: FactProps) {
  const known = recorded <= knownAt;
  return (
    <div className="sc-tl-row sc-bt-row" data-known={known}>
      <div className="sc-tl-name">
        <span className="sc-tl-title">{title}</span>
        <span className="sc-tl-meta">{known ? `recorded ${shortDate(recorded)}` : `not recorded by ${shortDate(knownAt)}`}</span>
        {hit ? (
          <span key={hit} className="sc-bt-hit">
            {hit}
          </span>
        ) : null}
      </div>
      <div className="sc-tl-track">
        {children}
        <span className={`sc-tl-known ${onAxis(recorded)}`} />
        <Lines validAt={validAt} knownAt={knownAt} />
      </div>
    </div>
  );
}

const VALID_OPTIONS = VALID_AT.map((value) => ({ value, label: shortDate(value) }));
const KNOWN_OPTIONS = KNOWN_AT.map((value) => ({ value, label: shortDate(value) }));

export function BitemporalScrubber() {
  const [validAt, setValidAt] = useState<ValidAt>("2026-10-01");
  const [knownAt, setKnownAt] = useState<KnownAt>("2026-06-01");
  const [touched, setTouched] = useState(false);
  const answers = auditAnswers(validAt, knownAt);
  const reading = readAt(validAt, knownAt);
  const laterKnown = LATER.knownAt <= knownAt;
  const questions = [
    { n: "Q1", question: "What was in force?", answer: answers.q1 },
    { n: "Q2", question: "Has that answer changed since?", answer: answers.q2 },
    { n: "Q3", question: `What did a merge on ${shortDate(validAt)} see?`, answer: answers.q3 },
    { n: "Q4", question: "Had the decision been replaced?", answer: answers.q4 },
    { n: "Q5", question: "Was it waived?", answer: answers.q5 },
  ];

  return (
    <Panel
      label="Try it: valid time and known time"
      title={
        <>
          Pick two dates. Get <mark>five answers</mark>.
        </>
      }
      mascot={reading.waived ? "needs-review" : reading.decision ? "verified" : "idle"}
      className="sc-scrub"
    >
      <div className="sc-pickers">
        <Choice
          legend={
            <>
              <i className="sc-key-line" data-kind="valid" /> In force on
            </>
          }
          options={VALID_OPTIONS}
          value={validAt}
          onChange={(value) => {
            setValidAt(value);
            setTouched(true);
          }}
          className="sc-choice-valid"
        />
        <Choice
          legend={
            <>
              <i className="sc-key-line" data-kind="known" /> As known on
            </>
          }
          options={KNOWN_OPTIONS}
          value={knownAt}
          onChange={(value) => {
            setKnownAt(value);
            setTouched(true);
          }}
          className="sc-choice-known"
        />
      </div>
      <div className="sc-tl sc-bt" aria-hidden="true">
        <div className="sc-tl-head">
          <span className="sc-label">2026</span>
          <div className="sc-tl-axis">
            {MONTHS.map((month) => (
              <span key={month}>{month}</span>
            ))}
          </div>
        </div>
        <Flag kind="valid" label="in force on" at={validAt} />
        <Fact
          title={FIRST.title}
          recorded={FIRST.knownAt}
          knownAt={knownAt}
          validAt={validAt}
          hit={reading.decision === "first" ? (reading.waived ? "waived" : "in force") : null}
        >
          <span className={`sc-tl-valid ${onAxis(FIRST.validFrom)}`} data-on="true">
            <span className="sc-tl-from">from&nbsp;</span>
            {shortDate(FIRST.validFrom)}
          </span>
          <span className={`sc-bt-replaced ${onAxis(LATER.validFrom)}`} data-on={laterKnown}>
            <span>replaced</span>
          </span>
        </Fact>
        <Fact title="A waiver on it" recorded={WAIVER.knownAt} knownAt={knownAt} validAt={validAt} hit={reading.waived ? "covers this day" : null}>
          <span className={`sc-tl-valid sc-bt-waiver ${onAxis(WAIVER.validFrom)}`} data-on="true" />
        </Fact>
        <Fact title={LATER.title} recorded={LATER.knownAt} knownAt={knownAt} validAt={validAt} hit={reading.decision === "later" ? "in force" : null}>
          <span className={`sc-tl-valid ${onAxis(LATER.validFrom)}`} data-on="true">
            <span className="sc-tl-from">from&nbsp;</span>
            {shortDate(LATER.validFrom)}
          </span>
        </Fact>
        <Flag kind="known" label="as known on" at={knownAt} />
      </div>
      <p className="sc-say" aria-live="polite">
        On <b>{shortDate(validAt)}</b>, reading the record as it stood on <b>{shortDate(knownAt)}</b>:
      </p>
      <dl className="sc-qa" data-touched={touched}>
        {questions.map(({ n, question, answer }) => (
          <div key={n} className="sc-qa-row" data-changed={answer.changed === true}>
            <dt>
              <span className="sc-qa-n">{n}</span> {question}
            </dt>
            <dd key={`${answer.short}|${answer.detail}`}>
              <b>{answer.short}</b>
              <span>{answer.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
