export const VALID_AT = ["2026-02-01", "2026-04-01", "2026-06-15", "2026-10-01"] as const;
export const KNOWN_AT = ["2026-01-15", "2026-06-01", "2026-09-01", "2026-12-01"] as const;

export type ValidAt = (typeof VALID_AT)[number];
export type KnownAt = (typeof KNOWN_AT)[number];

export interface AuditAnswers {
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  q5: string;
}

const DECISION = "no public buckets";
const LATER = "no public buckets, including website hosting";

function known(knownAt: KnownAt, since: KnownAt): boolean {
  return KNOWN_AT.indexOf(knownAt) >= KNOWN_AT.indexOf(since);
}

export function auditAnswers(validAt: ValidAt, knownAt: KnownAt): AuditAnswers {
  const decisionInForce = validAt !== "2026-02-01";
  const superseded = validAt === "2026-10-01" && known(knownAt, "2026-09-01");
  const waiverRecorded = known(knownAt, "2026-06-01");
  const waiverInWindow = validAt === "2026-06-15" && waiverRecorded;
  const inForce = !decisionInForce ? "No decision is in force yet. The record exists, and it starts on 2026-03-01." : superseded ? `${LATER} is in force. It replaced ${DECISION}.` : `${DECISION} is in force.`;
  return {
    q1: inForce,
    q2: waiverRecorded ? "The waiver was already on the record at this known time." : "At this known time the waiver had not been recorded yet. A later known time is when it appears.",
    q3: !decisionInForce
      ? `A merge on ${validAt} would see no in-force decision.`
      : validAt === "2026-10-01"
        ? `A merge on ${validAt} would see ${LATER} in force. The merge knows the supersession recorded on 2026-09-01, even when this known time does not.`
        : `A merge on ${validAt} would see ${DECISION} in force. The supersession is still in the future at that merge.`,
    q4: known(knownAt, "2026-09-01") ? `${LATER} supersedes ${DECISION} from 2026-09-01.` : "The supersession is not known yet. The earlier decision still stands in what was known then.",
    q5: waiverInWindow ? "The waiver covers 2026-06-01 to 2026-07-01, and this valid time sits inside it." : waiverRecorded ? "The waiver is known, and this valid time is outside its window, so it does not cover the decision." : "The waiver is not known at this time, so it cannot cover the decision.",
  };
}
