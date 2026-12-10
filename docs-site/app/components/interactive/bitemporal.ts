import { shortDate } from "./parts";

/** The days a reader can ask about (valid time) and the days whose record they can read (known time). */
export const VALID_AT = ["2026-02-01", "2026-04-01", "2026-06-15", "2026-10-01"] as const;
export const KNOWN_AT = ["2026-01-15", "2026-06-01", "2026-09-01", "2026-12-01"] as const;

export type ValidAt = (typeof VALID_AT)[number];
export type KnownAt = (typeof KNOWN_AT)[number];

/** The record. Each fact has the day it became known; none is rewritten later. */
export const FIRST = { title: "No public buckets", knownAt: "2026-01-15", validFrom: "2026-03-01" } as const;
export const WAIVER = { knownAt: "2026-06-01", validFrom: "2026-06-01", validTo: "2026-07-01" } as const;
export const LATER = { title: "No public buckets, including website hosting", knownAt: "2026-09-01", validFrom: "2026-09-01" } as const;

/** Today, for the fixture: every fact is on the record. */
export const NOW: KnownAt = "2026-12-01";

export interface Reading {
  decision: "first" | "later" | null;
  waived: boolean;
}

/** What was in force on `valid`, reading only the facts recorded by `known`. ISO dates compare as strings. */
export function readAt(valid: string, known: string): Reading {
  if (valid < FIRST.validFrom || known < FIRST.knownAt) return { decision: null, waived: false };
  const decision = known >= LATER.knownAt && valid >= LATER.validFrom ? "later" : "first";
  const waived = decision === "first" && known >= WAIVER.knownAt && valid >= WAIVER.validFrom && valid < WAIVER.validTo;
  return { decision, waived };
}

export function describe(reading: Reading): string {
  if (!reading.decision) return "Nothing in force";
  const title = reading.decision === "later" ? LATER.title : FIRST.title;
  return reading.waived ? `${title}, waived until ${shortDate(WAIVER.validTo)}` : title;
}

export interface Answer {
  /** The answer in a few words. */
  short: string;
  /** One line on why. */
  detail: string;
  /** Set when the answer differs from what is known today. */
  changed?: boolean;
}

export interface AuditAnswers {
  q1: Answer;
  q2: Answer;
  q3: Answer;
  q4: Answer;
  q5: Answer;
}

export function auditAnswers(valid: ValidAt, known: KnownAt): AuditAnswers {
  const then = readAt(valid, known);
  const now = readAt(valid, NOW);
  const merge = readAt(valid, valid);
  const same = then.decision === now.decision && then.waived === now.waived;
  const laterKnown = known >= LATER.knownAt;
  const waiverKnown = known >= WAIVER.knownAt;
  const inWindow = valid >= WAIVER.validFrom && valid < WAIVER.validTo;
  return {
    q1: {
      short: describe(then),
      detail:
        then.decision === null
          ? `The first decision starts on ${shortDate(FIRST.validFrom)}.`
          : then.decision === "later"
            ? `Recorded on ${shortDate(LATER.knownAt)}. It replaced the first decision.`
            : `Recorded on ${shortDate(FIRST.knownAt)}, in force from ${shortDate(FIRST.validFrom)}.`,
    },
    q2: same
      ? { short: "No, it is the same today.", detail: "Nothing recorded later changes it." }
      : { short: "Yes, it has changed.", detail: `Today the answer is: ${describe(now)}.`, changed: true },
    q3: {
      short: describe(merge),
      detail: `A merge reads what was recorded by ${shortDate(valid)}, whatever the known date says.`,
    },
    q4: laterKnown
      ? { short: `Yes, on ${shortDate(LATER.knownAt)}.`, detail: "A new row adds website hosting. The first row stays as it was." }
      : { short: "Not yet.", detail: `The replacement is recorded on ${shortDate(LATER.knownAt)}.` },
    q5: !waiverKnown
      ? { short: "No waiver is known yet.", detail: `The waiver is recorded on ${shortDate(WAIVER.knownAt)}.` }
      : {
          short: inWindow ? "Yes, on this day." : "Not on this day.",
          detail: `The waiver runs from ${shortDate(WAIVER.validFrom)} to ${shortDate(WAIVER.validTo)}.`,
        },
  };
}
