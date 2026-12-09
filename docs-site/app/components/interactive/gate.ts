export interface GateFixture {
  id: string;
  label: string;
  snippet: string;
  tone: "verified" | "needs-review" | "rejected";
  outcome: string;
  question: string;
  premises: string[];
}

export const GATE_FINGERPRINT = "sha256:4f1c0b7e9a2d83c6e5b4a19082736455c0ffee01aa22bb33cc44dd55ee66ff77";
export const GATE_SIGNATURE = "ed25519:9b1e7c4a0d55e8f21a6c3b90d4e7f8123456789abcdef0123456789abcdef0123";

export const GATE_FIXTURES: GateFixture[] = [
  {
    id: "private-bucket",
    label: "Private bucket",
    snippet: 'resource "aws_s3_bucket_acl" "logs" {\n  acl = "private"\n}',
    tone: "verified",
    outcome: "Verified. The ACL is private, so the decision holds.",
    question: "Is this bucket ACL allowed?",
    premises: ["The decision forbids public-read and public-read-write ACLs.", "This snippet sets the ACL to private."],
  },
  {
    id: "comment-only",
    label: "Comment only",
    snippet: "# TODO: confirm this bucket is not public\nresource \"aws_s3_bucket\" \"logs\" {}",
    tone: "needs-review",
    outcome: "Needs review. The snippet does not set an ACL, so a person has to look.",
    question: "Is this bucket ACL allowed?",
    premises: ["The decision forbids a public ACL.", "This snippet has no ACL attribute, only a comment."],
  },
  {
    id: "public-acl",
    label: "Public ACL",
    snippet: 'resource "aws_s3_bucket_acl" "site" {\n  acl = "public-read"\n}',
    tone: "rejected",
    outcome: "Rejected. public-read is a violation of the decision.",
    question: "Is this bucket ACL allowed?",
    premises: ["The decision forbids public-read and public-read-write ACLs.", "This snippet sets the ACL to public-read."],
  },
];

export function gateFixture(id: string): GateFixture {
  return GATE_FIXTURES.find((fixture) => fixture.id === id) ?? GATE_FIXTURES[0]!;
}
