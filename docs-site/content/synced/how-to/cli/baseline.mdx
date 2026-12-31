# Baselines

## Context

On Monday Sarah, a security engineer in an online shop, turns on a new decision: no storage bucket may be public. One bucket has been public for years, and another team still depends on it. An hour later Tom, a backend developer, opens a pull request that raises a timeout, and CI runs the new check on the whole Terraform plan.

## Problem

Tom's pull request fails on a bucket that Tom never touched, and so does everyone else's. By lunch someone asks to switch the check off. Waiting until the old bucket is fixed isn't better, because new public buckets can land in the meantime.

## Before you start

- The decision is in the repository, with a check that `ipso check` can run. Sarah's uses the [Terraform plan template](templates.md) `aws/s3-no-public-acl`.
- You have the input of that check. Here it's a Terraform plan, saved with `terraform show -json tfplan > plan.json`.
- Not every check can have a baseline. The exceptions are under [What cannot be baselined](#what-cannot-be-baselined).

## Solution

A baseline is a list of the violations that are already there. Later checks waive those, keep counting them, and still fail on a new one. So the decision is in force from the first day, and nobody has to fix everything first.

### 1. Tom: see what blocks the pull request

Tom compiles the decisions and runs the same check as CI:

```bash run exit=1
ipso compile
ipso check plan plan.json
```

```text output
docs/decisions/no-public-s3-acl.md: checks[0] (opa): compiled 2 artifacts
no-public-s3-acl: checks[0] (block): aws_s3_bucket.artifacts: aws_s3_bucket_acl.artifacts acl must not be public-read
```

The decision is right, but it stops the wrong person. `artifacts` is the old bucket.

### 2. Sarah: record what was already there

Sarah creates a baseline from the same plan:

```bash run
ipso baseline create plan plan.json
```

```text output
no-public-s3-acl: checks[0]: recorded 1
wrote .ipso/baseline.json, run ipso compile to apply it
```

One old violation is on the list. Sarah commits `.ipso/baseline.json`, so the team can review it like any other change.

### 3. Tom: run the same check again

The baseline applies after the next `ipso compile`. The plan hasn't changed:

```bash run
ipso compile
ipso check plan plan.json
```

```text output
docs/decisions/no-public-s3-acl.md: checks[0] (opa): compiled 2 artifacts
no-public-s3-acl: checks[0] (block): waived (baseline: 1)
```

Tom can merge. The old bucket isn't forgotten, because every result still counts it.

### 4. Tom: add a public bucket by mistake

A week later Tom adds a bucket for exports and leaves it public. The new plan is in `next-plan.json`:

```bash run exit=1
ipso check plan next-plan.json
```

```text output
no-public-s3-acl: checks[0] (block): aws_s3_bucket.exports: aws_s3_bucket_acl.exports acl must not be public-read
no-public-s3-acl: checks[0] (block): baselined: 1
```

The old bucket is still set aside, and the new one is stopped.

### 5. Kate: clean up and shorten the list

Weeks later Kate, a platform engineer, makes both buckets private and saves the plan as `clean-plan.json`. Then Kate updates the baseline:

```bash run
ipso check plan clean-plan.json
ipso baseline update plan clean-plan.json
```

```text output
no-public-s3-acl: checks[0] (block): pass
no-public-s3-acl: checks[0]: removed 1, kept 0
wrote .ipso/baseline.json, run ipso compile to apply it
```

The list is empty. If the old bucket becomes public again, the check fails.

### Other engines

`ipso baseline create|update` takes the same arguments as `ipso check`, including `--env` and `--input`, for `plan`, `checkov`, `depcruise`, `semgrep`, `archunit`, `importlinter`, `kyverno`, `gatekeeper`, and `eslint`. Run it once per engine. For Semgrep, that is:

```bash
ipso compile
ipso baseline create semgrep .
ipso compile
ipso check semgrep .
```

Commit `.ipso/baseline.json`. The new baseline applies after the next `ipso compile`, which copies it into the build the way it copies waivers. `--report`, `--sarif`, and `--bundle` are refused here.

### Create and update

- `create` adds an entry for each selected check that has none for this input. A clean check gets an empty entry, so running `create` again cannot absorb a later violation.
- `update` only removes fingerprints that no longer occur. It never adds one, so a baseline can only shrink. Run it after fixing violations.
- If a check cannot evaluate, nothing is written and the command exits `1`.
- Neither command changes a baseline stored on a server.

### What a check reports

| Violations | Result | Exit code |
| --- | --- | --- |
| All covered | `waived`, printed as `waived (baseline: N)` | `0` |
| Some not covered | `fail`, and `violations` counts the uncovered ones | Follows the mode |

The terminal prints each uncovered violation and a baselined count. An error is never baselined, and an in-force waiver still covers the whole check. SARIF marks a baselined result at `note` level with a `Baselined:` message and a suppression. GitHub ignores suppressions, so that alert stays open at note severity until `update` removes its fingerprint and the violation is gone.

A local baseline has no deadline. It applies while its decision is in force.

### What the report carries

A report written with `--report` is version 2. Each verdict also holds `fingerprints`, the sorted digests of every violation of the check, covered by the local baseline or not, so the control plane can read them against the baseline recorded for the decision and repository. They are the digests of this file, so they are the ones `ipso baseline export` prints and the salt is not in the report. The list is empty when the check has no baseline in the build, a waiver covers it, it failed to evaluate, or a violation has no identity, because the control plane reads the list as the whole of the check. `ipso premise check --report` is not a verdict report and stays at version 1.

### What cannot be baselined

`ipso check ci` results and Checkov's `check not reported` mean a control did not run, so a baseline would switch that control off. They stay failures, and `create` reports how many it skipped. `ipso baseline create ci` is refused. Use a waiver with an expiry instead. Snyk, Wiz, SonarQube, and Dependabot are refused too. An open finding has no file or resource to fingerprint, and a waiver with an expiry is how that advisory is accepted for a period.

### What a fingerprint covers

A fingerprint uses the rule and the file, module pair, or resource, numbered by occurrence, with no line number. A finding that moves keeps its fingerprint, and a baseline of n repeats waives at most n.

- Fixing one baselined finding and adding a new one in the same file waives the new one until `update` runs.
- When a new repeat of a baselined finding appears earlier in the same file, the earlier one is treated as covered and the later, older one is reported. The count is right, but the line shown may be the older finding.
- Reordering a decision's checks changes every fingerprint of those checks.
- `update` over fewer paths under the same input name drops fingerprints that are still valid, and those violations then fail. Give each path set its own `--input` to avoid this. To recover, remove that entry from the file and run `create` again.

### Several inputs

A check holds one baseline per input, and an input is named by `--env`, `--input`, or both. Use the same names on `ipso baseline` and on `ipso check`.

```bash
ipso baseline create plan prod.json --env prod
ipso baseline create plan staging.json --env staging
ipso baseline create plan stack-a.json --input stack-a
ipso baseline create semgrep services/a --input service-a
ipso compile
ipso check plan prod.json --env prod
```

- `--input` takes 1 to 64 letters, digits, `.`, `_`, or `-`, and starts with a letter or digit. `ipso check ci` does not take it.
- `create` and `update` touch only the input they name, so `update` for one environment leaves the others alone.
- A baseline never crosses inputs, even for the same resource address, because the names feed the fingerprint.
- A check run with different names than its baseline matches nothing, so its violations fail. If everything suddenly fails in CI, compare the `--env` and `--input` values first.
- Renaming an input means creating its baseline again.
- One decision holds at most 100,000 fingerprints across all its inputs.

### Upload a baseline to the control plane

The control plane applies a decision's grandfather terms to the baseline you record there, and the CLI never opens a connection, so the upload is two steps.

```bash
ipso baseline export 01M5C5QEHHNXJ3D7X2ZCMGXQT7 > baseline-export.json
```

`export` takes the id of the decision's EDR file, reads `.ipso/baseline.json`, and prints the fingerprints of every check, environment and input of that decision as one sorted list. It prints no salt, check index, environment or input name, writes no file, and runs no check. Then a person with the decision-owner role opens **Record a baseline** on the decision in the web app, types the repository as `owner/name`, and chooses the file.

- A decision with no entry in the file, or only empty entries, prints nothing and exits `1`.
- The web app refuses a file made for another decision, and a body over 1 MiB, which is about 15,600 fingerprints. It sends nothing in either case.
- A baseline is recorded once for a decision and a repository, and neither the app nor `ipso baseline update` changes it afterwards. Review the local file before you export it.
- A decision needs its grandfather terms first, which the supersession page records.

### Protecting the file

Anyone who can commit can edit `.ipso/baseline.json` and waive a violation, so put it under `CODEOWNERS`. A signed bundle pins the baseline it was packed with, so editing the file afterwards does not change a `--bundle` check.

The file holds a random salt. Repository readers can see it, and it is never uploaded (`ipso baseline export` leaves it out), so a server that stores fingerprints cannot confirm a guessed path. The manifest carries the salt too, so treat a bundle with a baseline as you would the repository. If you delete the file and create it again, the new salt no longer matches any baseline already stored on a server.

## Check the result

Run the check twice. With the violations you recorded, it exits `0` and prints `waived (baseline: N)`. With a new one, it exits `1` and names it. For Sarah's team, that is Tom's pull request passing in step 3 and the exports bucket failing in step 4.

## Limits

- A baseline doesn't fix anything. The old bucket stays public until someone changes it.
- A baseline has no deadline, so it isn't a waiver. To accept a violation until a date, use a [time-boxed waiver](../docs-site/content/docs/explanation/waivers.mdx).
- [What cannot be baselined](#what-cannot-be-baselined) and [what a fingerprint covers](#what-a-fingerprint-covers) have their own sections above.

## Next

If you use the control plane, [upload the baseline](#upload-a-baseline-to-the-control-plane) so that it reads the results the same way. Then [protect the file](#protecting-the-file), because anyone who can commit can edit it.
