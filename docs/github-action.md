# GitHub Action

## Context

Tom, a backend developer in an online shop, opens a pull request with a public bucket for invoices. The check in CI fails, as it should. Sarah, a security engineer, wants to see what it found: today on the pull request, and next month in a report.

## Problem

The job stops at the first error. The findings are in a log that only Tom opens, the upload step after it never ran, and in a few months the log is gone. Making the check pass so that the upload runs would be worse. A pull request needs the check on the runner, with the SARIF file still uploaded when the check fails, and with no call to an ipso service.

## Before you start

The action runs in your runner. The [example workflow](#example-workflow) is the starting point. The [`ipsofacto-io/examples` workflow](https://github.com/ipsofacto-io/examples/blob/main/.github/workflows/ipso.yml) runs the same job against the [Terraform example](https://github.com/ipsofacto-io/examples/tree/main/terraform).

## Solution

[`ipsofacto-io/ipso-action`](https://github.com/ipsofacto-io/ipso-action) runs one ipso check in a GitHub Actions job, uploads its SARIF file to code scanning, and keeps the SARIF file and the verdict report as a workflow artifact. It does both when the check fails too, and only then fails the job. It runs in your runner and calls no ipso service.

### 1. Kate: see what the job will do

Kate, a platform engineer, runs the same commands as the action on Tom's plan:

```bash run exit=1
ipso check
ipso compile
ipso check plan plan.json --report report.json --sarif ipso.sarif
```

```text output
docs/decisions/no-public-s3-acl.md: ok
docs/decisions/no-public-s3-acl.md: checks[0] (opa): compiled 2 artifacts
no-public-s3-acl: checks[0] (block): aws_s3_bucket.invoices: aws_s3_bucket_acl.invoices acl must not be public-read
```

The last command exits `1`. The two files are there anyway:

```bash run
ls report.json ipso.sarif
```

```text output
ipso.sarif
report.json
```

`ipso.sarif` is what GitHub shows as an alert. `report.json` holds the verdicts and the hash of the plan, for Sarah's report.

### 2. Kate: add the job

Kate copies the [example workflow](#example-workflow) below, pins the action to a full commit SHA and makes the job required on `main`.

### 3. Sarah: read the result

On Tom's pull request the job is red, and the finding is an alert under code scanning, with the name of the decision. Both files are attached to the workflow run. Tom fixes the bucket, the next run is green, and the alert closes.

### Example workflow

This job checks a Terraform plan on every pull request. The [`ipsofacto-io/examples` workflow](https://github.com/ipsofacto-io/examples/blob/main/.github/workflows/ipso.yml) runs the same check against the [Terraform sample folder](https://github.com/ipsofacto-io/examples/tree/main/terraform).

```yaml
name: ipso

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  plan:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write # upload the SARIF file to code scanning
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - name: Write the plan
        run: |
          terraform init -input=false
          terraform plan -input=false -out p
          terraform show -json p > plan.json
      - uses: ipsofacto-io/ipso-action@<commit-sha> # pin a full commit SHA
        with:
          command: plan
          args: plan.json
          env: prod
```

Run the plan step without production secrets where you can. Only the verdicts and the plan hash reach the uploaded files, and the plan itself stays in the runner.

### What a step runs

A step runs `ipso check`, then `ipso compile`, then `ipso check <command> <args> --report <file> --sarif <file>`. The first command that fails stops the run. The uploads still run for whatever was written, and then the step fails.

`command` is one of the engine checks: `plan`, `ci`, `checkov`, `snyk`, `wiz`, `sonarqube`, `dependabot`, `pulumi`, `cloudformation`, `arm`, `depcruise`, `semgrep`, `archunit`, `importlinter`, `kyverno`, `gatekeeper`, or `eslint`. `plan`, `ci`, `checkov`, `pulumi`, `cloudformation`, and `arm` need nothing more. `snyk`, `wiz`, `sonarqube`, and `dependabot` read an evidence file the job wrote, and the action does not run the scanner. The default `version` is 0.8.0, which contains all of these commands. Release v0.1.0 of the action installs 0.3.0 and does not know `snyk`, `wiz`, `sonarqube`, and `dependabot`, so pin a later commit. The remaining commands need their pinned engine on `PATH`, so install it in an earlier step.

### More than one run

Use one step per named run. `env` and `input` become `--env` and `--input` and name the SARIF category, so these two runs do not close each other's alerts, as [baseline.md](baseline.md) and [sarif.md](sarif.md) describe:

```yaml
      - uses: ipsofacto-io/ipso-action@<commit-sha>
        with:
          command: plan
          args: stacks/network/plan.json
          env: prod
          input: network
      - uses: ipsofacto-io/ipso-action@<commit-sha>
        with:
          command: plan
          args: stacks/data/plan.json
          env: prod
          input: data
```

### Private repositories and forks

A private repository without code scanning sets `upload-sarif: "false"` and keeps the artifact. A pull request from a fork gets a read-only token, so the action skips the code scanning upload there and keeps the artifact.

The [action's README](https://github.com/ipsofacto-io/ipso-action#readme) lists every input and output and how the action verifies the CLI it installs.

## Check the result

The job fails when the check exits non-zero. The SARIF file is uploaded to code scanning, and the SARIF file and the verdict report are workflow artifacts.

## Limits

It calls no ipso service. A failed job blocks a merge only if the repository requires it. What a step runs, and what a fork or a private repository changes, is under [What a step runs](#what-a-step-runs) and [Private repositories and forks](#private-repositories-and-forks).

## Next

GitLab is [gitlab.md](gitlab.md). Azure Pipelines is [azure-pipelines.md](azure-pipelines.md).
