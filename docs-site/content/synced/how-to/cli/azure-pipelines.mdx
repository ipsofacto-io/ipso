# Azure Pipelines

## Context

Tom, a backend developer in an online shop, changes a storage bucket for invoices, and the Azure Pipelines job turns red. That's correct: the plan breaks a decision. Sarah, a security engineer, opens the run to see which one, for the monthly review.

## Problem

There's nothing to open. The job failed, so it never reached the step that publishes the report. Sarah has to read the log and copy the line by hand. The check has to fail the job when a decision fails, and the SARIF file still has to be published. And the task that does it shouldn't need a token to the shop's Azure DevOps.

## Before you start

The task in [`packaging/azure-pipelines`](../packaging/azure-pipelines) runs one ipso check on a Linux or macOS agent. Windows agents are refused.

Publishing the extension to the Marketplace is a manual step. Until that upload exists, a pipeline cannot reference `IpsoCheck@1`.

## Solution

The task checks and writes the files. A separate step publishes them, also when the check failed. The task runs in your agent and calls no ipso service. It holds no PAT and no `System.AccessToken`.

### 1. Kate: see what the task will do

Kate, a platform engineer, runs the same commands on Tom's plan:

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

The exit code is `1`, and both files have been written before that.

### 2. Kate: publish on failure too

The publish step has `condition: succeededOrFailed()`. That one line is the difference between Sarah's empty run and a run with a report. Kate copies the [example pipeline](#example-pipeline), which has it.

### 3. Sarah: open the report

The job is still red. The `ipso-evidence` artifact is attached to the run, with the SARIF file and the verdict report.

### What the task does

It writes the SARIF file and the verdict report under the agent temp directory, and the pipeline publishes that directory. The task installs ipso 0.8.0 only, after the sha256 in [`task/checksums.txt`](../packaging/azure-pipelines/task/checksums.txt) matches the archive. `cli-path` skips that install for a binary you already placed on the agent, and that binary is not hashed.

### Example pipeline

This job checks a plan that breaks a blocking decision, so the task fails the job. The publish step still runs. The [`ipsofacto-io/examples` Azure Pipelines sample](https://github.com/ipsofacto-io/examples/tree/main/azure) has the same pipeline. It has not been run on Azure DevOps. `ci / azure-pipelines` in this repository proves the exit code and the files.

```yaml
trigger:
  - main

pr:
  - main

pool:
  vmImage: ubuntu-latest

steps:
  - checkout: self
    persistCredentials: false
  - task: IpsoCheck@1
    name: ipso
    inputs:
      command: plan
      args: azure/plans/public.json
  - task: PublishPipelineArtifact@1
    condition: succeededOrFailed()
    inputs:
      targetPath: $(ipso.evidenceDir)
      artifact: ipso-evidence
```

Run the job without production secrets where you can. The report carries the plan hash and the verdicts. Resource addresses stay in the agent log, not in the published files.

### What a step runs

A step runs `ipso check`, then `ipso compile`, then `ipso check <command> <args> --report <file> --sarif <file>`. `--bundle` in `args` skips the compile. The first command that fails stops the run. When the check wrote files, they are still there, and then the task exits with the check's code.

`command` is one of `plan`, `ci`, `checkov`, `snyk`, `wiz`, `sonarqube`, `dependabot`, `pulumi`, `cloudformation`, `arm`, `depcruise`, `semgrep`, `archunit`, `importlinter`, `kyverno`, `gatekeeper`, or `eslint`. `args` is split on whitespace and no shell expands it. `args` cannot set `--report`, `--sarif`, `--env`, or `--input`. `env` and `input` become those flags. `snyk`, `wiz`, `sonarqube`, and `dependabot` read an evidence file the job wrote. The task does not run those scanners.

`depcruise`, `semgrep`, `archunit`, `importlinter`, `kyverno`, `gatekeeper`, and `eslint` need their pinned engine on `PATH`. Install it in an earlier step. The task does not install engines.

### More than one run

Use one job per named run, or publish each evidence directory under its own artifact name. Two publishes of `ipso-evidence` in one job fail the second upload.

```yaml
  - task: IpsoCheck@1
    name: network
    inputs:
      command: plan
      args: stacks/network/plan.json
      env: prod
      input: network
  - task: PublishPipelineArtifact@1
    condition: succeededOrFailed()
    inputs:
      targetPath: $(network.evidenceDir)
      artifact: ipso-evidence-network
```

### Private agents

An agent without `sha256sum` or `shasum` cannot install the pinned release. An air-gapped agent sets `cli-path` to a binary it already mirrored. That path skips the hash, so the pipeline is trusting its own file.

## Check the result

A plan that breaks a blocking decision fails the job. The publish step still runs. `ci / azure-pipelines` in this repository proves the exit code and the files. The example has not been run on Azure DevOps.

## Limits

The task installs ipso 0.8.0 only, after the checksum matches. `cli-path` skips that install, and that binary is not hashed.

## Next

The example pipeline is under [Example pipeline](#example-pipeline). GitHub Actions is [github-action.md](github-action.md).
