# GitLab

## Context

It's Friday evening. Tom, a backend developer in an online shop, has a merge request that adds a bucket for invoices. The job that checks the plan is red. GitLab still shows the Merge button, everyone else has gone home, and Tom presses it.

## Problem

On Monday Sarah finds a public bucket full of invoices, and a red job that nobody read. A merge request can merge while a decision fails, unless the pipeline is required and the job exits non-zero. The component does not change that project setting.

## Before you start

The component in [`packaging/gitlab`](../packaging/gitlab) runs one ipso check on a Linux or macOS runner. Windows runners are refused.

Publishing the component to the CI/CD Catalog is a manual step. Until that release exists, a pipeline cannot include it.

## Solution

The component runs the check in your runner and calls no ipso service. A failed check exits non-zero. A project that requires a successful pipeline then blocks the merge request. And because the findings are on the merge request itself, Tom sees them before the button.

### 1. Kate: see what the job will print

Kate, a platform engineer, runs the job's three commands on Tom's plan:

```bash run exit=1
ipso check
ipso compile
ipso check plan plan.json
```

```text output
docs/decisions/no-public-s3-acl.md: ok
docs/decisions/no-public-s3-acl.md: checks[0] (opa): compiled 2 artifacts
no-public-s3-acl: checks[0] (block): aws_s3_bucket.invoices: aws_s3_bucket_acl.invoices acl must not be public-read
```

The exit code is `1`, and in the pipeline it fails the job.

### 2. Kate: require the pipeline

This is the part that would have stopped Friday's merge. In the project settings Kate makes a successful pipeline a condition for merging. The component can't do that for the project.

### 3. Kate: include the component

Kate adds the [example pipeline](#example-pipeline) with the plan of the project. It hasn't been run on GitLab yet, so Kate tries it on a merge request that should fail before anyone relies on it.

### What the component does

It writes `ipso-evidence/report.json`, `ipso-evidence/ipso.sarif`, and `ipso-evidence/gl-code-quality.json`. GitLab shows the Code Quality report on the merge request Reports tab, including when the job fails. Inline annotations on the diff are a GitLab Ultimate feature of that same report. The component does not set `artifacts:reports:sarif`, because GitLab ingests those findings only after a successful job.

It unsets the job token, the clone URL that embeds that token, `DOCKER_AUTH_CONFIG`, and the registry, dependency-proxy, and deploy passwords before it downloads ipso or runs a check. Before ipso runs, it removes userinfo from every http and https URL in `.git/config` and in each submodule config under `.git/modules`, it removes http extraheader lines, it removes a symlink at `ipso-evidence` without following it, and it refuses a symlink at those config files. The component installs ipso 0.8.0 only, after the sha256 in [`checksums.txt`](../packaging/gitlab/checksums.txt) matches the archive. `cli-path` skips that install for a binary you already placed on the runner, and that binary is not hashed.

### Example pipeline

The example uses the path and version of the Catalog release. This job checks a plan that breaks a blocking decision, so the job fails. The Code Quality report is still published. The [`ipsofacto-io/examples` GitLab sample](https://github.com/ipsofacto-io/examples/tree/main/gitlab) has the same pipeline. It has not been run on GitLab. `ci / gitlab` in this repository proves the exit code and the files.

```yaml
workflow:
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH

include:
  - component: $CI_SERVER_FQDN/<group>/<project>/check@<version>
    inputs:
      command: plan
      args: gitlab/plans/public.json
```

Run the job without production secrets where you can. The report carries the plan hash and the verdicts. Resource addresses stay in the runner log, not in the published files. A check that passes still fails when `python3` is missing, because the Code Quality report is required. The default image is `ubuntu:24.04`.

### What the job runs

The job runs `ipso check`, then `ipso compile`, then `ipso check <command> <args> --report <file> --sarif <file>`. `--bundle` in `args` skips the compile. The first command that fails stops the run. When the check wrote files, they are still there, and then the job exits with the check's code. When check or compile fails before a SARIF file exists, the job writes an empty Code Quality report and still exits with that failure's code. When a SARIF file exists and the conversion fails, the job writes one blocker that says the report could not be written, without copying the SARIF body, and it still exits with the check's code.

`command` is one of `plan`, `ci`, `checkov`, `snyk`, `wiz`, `sonarqube`, `dependabot`, `pulumi`, `cloudformation`, `arm`, `depcruise`, `semgrep`, `archunit`, `importlinter`, `kyverno`, `gatekeeper`, or `eslint`. `args` is split on whitespace and no shell expands it. `args` cannot set `--report`, `--sarif`, `--env`, or `--input`. `env` and `input` become those flags. `snyk`, `wiz`, `sonarqube`, and `dependabot` read an evidence file the job wrote. The component does not run those scanners.

`depcruise`, `semgrep`, `archunit`, `importlinter`, `kyverno`, `gatekeeper`, and `eslint` need their pinned engine on `PATH`. Install it in an earlier job. The component does not install engines.

### More than one run

Include the component once per pipeline. The job name is `ipso-check`, so a second include fails the pipeline. Use one pipeline per named run.

### Private runners

A runner without `sha256sum` or `shasum` cannot install the pinned release. An air-gapped runner sets `cli-path` to a binary it already mirrored. That path skips the hash, so the pipeline is trusting its own file. A runner without `python3` cannot write the Code Quality report.

## Check the result

A failed check exits non-zero. The job writes `ipso-evidence/report.json`, `ipso-evidence/ipso.sarif`, and `ipso-evidence/gl-code-quality.json`. GitLab shows the Code Quality report on the merge request Reports tab, including when the job fails.

## Limits

The component installs ipso 0.8.0 only, after the checksum matches. `cli-path` skips that install and skips the hash. It does not install engines, and it does not run snyk, wiz, sonarqube, or dependabot.

## Next

The example pipeline and the inputs are under [Example pipeline](#example-pipeline). A GitHub Actions job is [github-action.md](github-action.md).
