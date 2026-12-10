export interface GateFixture {
  id: string;
  label: string;
  snippet: string;
  /** The line of the snippet the verdict turns on, counted from 0. */
  focusLine: number;
  tone: "verified" | "needs-review" | "rejected";
  outcome: string;
  premises: string[];
}

export const GATE_QUESTION = "Is this bucket ACL allowed?";

export const GATE_FIXTURES: GateFixture[] = [
  {
    id: "private-bucket",
    label: "Private bucket",
    snippet: 'resource "aws_s3_bucket_acl" "logs" {\n  acl = "private"\n}',
    focusLine: 1,
    tone: "verified",
    outcome: "The ACL is private, so the decision holds.",
    premises: ["The decision forbids public-read and public-read-write ACLs.", "This snippet sets the ACL to private."],
  },
  {
    id: "comment-only",
    label: "Comment only",
    snippet: '# TODO: confirm this bucket is not public\nresource "aws_s3_bucket" "logs" {}',
    focusLine: 0,
    tone: "needs-review",
    outcome: "The snippet sets no ACL, so a person has to look.",
    premises: ["The decision forbids a public ACL.", "This snippet has no ACL attribute, only a comment."],
  },
  {
    id: "public-acl",
    label: "Public ACL",
    snippet: 'resource "aws_s3_bucket_acl" "site" {\n  acl = "public-read"\n}',
    focusLine: 1,
    tone: "rejected",
    outcome: "The ACL is public-read, which the decision forbids.",
    premises: ["The decision forbids public-read and public-read-write ACLs.", "This snippet sets the ACL to public-read."],
  },
];

export function gateFixture(id: string): GateFixture {
  return GATE_FIXTURES.find((fixture) => fixture.id === id) ?? GATE_FIXTURES[0]!;
}
