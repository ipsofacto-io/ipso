# Pulumi, CloudFormation, CDK, and Bicep

## Context

An online shop has three teams and three infrastructure tools. Emma's payments team uses Pulumi, Tom's team uses the AWS CDK, and a third one writes Bicep. Kate, a platform engineer, reviews the changes of all three. This morning there's one from each: a generated password, a log bucket and a storage account.

## Problem

Kate has good rules for Terraform plans, and none of these tools emits one. A policy written for `terraform-plan` does not see a Pulumi preview or a Bicep build unless a check reads that file. So Kate keeps three setups up to date by hand, each with its own format, and the one that falls behind is the one that misses something.

## Before you start

Each check reads a file the tool wrote and calls nothing: it runs no tool, resolves no parameter, and evaluates no expression. Produce the file with the command in [the table](#which-command-for-which-tool).

## Solution

`ipso check pulumi`, `ipso check cloudformation`, and `ipso check arm` evaluate repository Rego against the output of other IaC tools, with the same modes, waivers, baselines, reports, and SARIF as `ipso check plan`. Kate keeps one folder of decisions, whatever tool they're for. The commands and the output below are from the [`adapters` example](https://github.com/ipsofacto-io/examples/tree/main/adapters).

### 1. Emma: check a Pulumi preview

Emma's program generates a database password with 8 characters. The decision asks for 16:

```bash
ipso compile
pulumi preview --json > preview.json
ipso check pulumi preview.json
```

```text
long-generated-passwords: checks[0] (block): urn:pulumi:dev::adapters-fail::random:index/randomPassword:RandomPassword::databasePassword: generated passwords have at least 16 characters
```

### 2. Tom: check a CDK app

One setting makes Tom's log bucket public. `cdk synth` writes a CloudFormation template, and ipso reads that:

```bash
cdk synth
ipso check cloudformation cdk.out/AdaptersSample.template.json
```

```text
no-public-buckets: checks[0] (block): Logs6819BB44: S3 buckets have no public ACL
```

### 3. Kate: check the third team's Bicep

Bicep builds an ARM template. The storage account is inside a module, where it's easy to overlook:

```bash
bicep build main.bicep --outfile main.json
ipso check arm main.json
```

```text
no-public-blobs: checks[0] (block): Microsoft.Storage/storageAccounts/ipsosamplepublic: storage accounts refuse public blob access
```

Three tools and two clouds, and Kate reads one kind of result: decision, resource, reason. Each command exits `1`. Tom makes the bucket private, runs `cdk synth` again, and the check passes.

### Which command for which tool

| Tool | Write the input with | Check with | Check target |
| --- | --- | --- | --- |
| Pulumi | `pulumi preview --json > preview.json` | `ipso check pulumi preview.json` | `pulumi-preview` |
| CloudFormation | Your template, YAML or JSON | `ipso check cloudformation template.yaml` | `cloudformation-template` |
| CDK | `cdk synth`, then each `cdk.out/<stack>.template.json` | `ipso check cloudformation cdk.out/App.template.json` | `cloudformation-template` |
| Bicep | `bicep build main.bicep --outfile main.json` | `ipso check arm main.json` | `arm-template` |
| ARM | Your template | `ipso check arm azuredeploy.json` | `arm-template` |

[`ipsofacto-io/examples`](https://github.com/ipsofacto-io/examples/tree/main/adapters) runs all four real tools on every pull request, with one example that passes and one that fails for each.

### Write a decision

A check names the target and one repository Rego file. A check for one target is not evaluated for another, so a Terraform plan check never reads a CloudFormation template.

```yaml
checks:
  - engine: opa
    target: cloudformation-template
    ref: policies/no-public-buckets.rego
```

Run `ipso compile` first, as for a plan. The built-in templates of [templates.md](templates.md) target Terraform plans only, because attribute names differ between tools.

### What a policy reads

Every adapter writes the same shape, a subset of `terraform show -json`:

```json
{
  "format_version": "1.0",
  "adapter": "cloudformation",
  "resource_changes": [
    {
      "address": "LogsBucket",
      "mode": "managed",
      "type": "AWS::S3::Bucket",
      "name": "LogsBucket",
      "change": {
        "actions": ["create"],
        "before": null,
        "after": {"AccessControl": "PublicRead"},
        "after_unknown": {}
      },
      "attributes": {"DeletionPolicy": "Retain"}
    }
  ]
}
```

So a policy reads the same way for every tool:

```rego
package sample.no_public_buckets

deny contains violation if {
  some resource in input.resource_changes
  resource.type == "AWS::S3::Bucket"
  resource.change.after.AccessControl == "PublicRead"
  violation := {"msg": "S3 buckets have no public ACL", "address": resource.address}
}
```

### Pulumi

The input is the JSON that `pulumi preview --json` prints.

- `address` is the URN, `type` is the Pulumi type token, such as `aws:s3/bucket:Bucket`, and `name` is the last part of the URN.
- `after` is `newState.inputs`, and `before` is `oldState.inputs`. A step with no new state, such as a delete, has `after: null`.
- `actions` follows the step's `op`: `same` is `no-op`, `create` and `create-replacement` are `create`, `update` is `update`, `replace` is `delete` and `create`, `delete`, `delete-replaced`, and the discard operations are `delete`, and `read` and `refresh` are `read`. An `op` ipso does not know fails the input.

Limits:

- Provider and stack steps are included. Filter on `type`.
- A value not known at preview is Pulumi's placeholder string, `after_unknown` stays empty, and a policy that compares it passes. Pulumi prints a secret as a marker object or as `[secret]`, so a policy cannot read it.
- A failed preview writes no `steps`, and that fails the input.
- Pulumi's own [CrossGuard](https://www.pulumi.com/docs/iac/crossguard/) runs earlier and sees more. This path is for decisions you want recorded and waived in ipso.

### CloudFormation and CDK

The input is one template, in YAML or JSON. `cdk synth` writes JSON, one file per stack.

- `address` and `name` are the logical id, and `type` is `Type`.
- `after` is `Properties`, `actions` is always `create`, because a template has no plan, and `before` is `null`.
- `attributes` holds every other key of the resource, such as `DeletionPolicy`, `Condition`, and `Metadata`. CDK's `aws:cdk:path` is there.
- A short intrinsic reads as its long form: `!Ref x` is `{"Ref": "x"}`, `!Sub x` is `{"Fn::Sub": "x"}`, and `!GetAtt a.b` is `{"Fn::GetAtt": ["a", "b"]}`.

Limits:

- Parameters, mappings, conditions, and intrinsics are not resolved. `AccessControl: !Ref Acl` reads as `{"Ref": "Acl"}`, so a policy comparing it to a string passes. Refuse references on the attributes that matter.
- Macros and transforms do not run, so a SAM template reads as `AWS::Serverless::Function`, and `Fn::ForEach` fails the input.
- A nested stack is one resource. Its template is not read. Check each template yourself.
- YAML anchors, aliases, merge keys, and repeated keys fail the input. CloudFormation refuses aliases too.
- CDK assets, such as Lambda code, are not read. Each stack is one run, and `--input` names it.

### Bicep and ARM

The input is one ARM template in JSON. `bicep build` writes that, so a check needs no Azure account.

- `type` is the full type, such as `Microsoft.Storage/storageAccounts`, and `name` is as written, usually an expression.
- `address` is `<type>/<name>`, or the symbolic name in a `languageVersion` 2.0 template.
- `after` is the whole resource, without its children, so a policy reads `after.properties.allowBlobPublicAccess`, `after.sku`, or `after.location`. `actions` is always `create`.
- Child resources get the parent's type and name as a prefix. The inline templates of nested deployments are walked, because a Bicep module compiles to one.

Limits:

- Parameters and expressions are not evaluated. `[parameters('tier')]` reads as that string, and a value passed into a module is not visible inside it. Refuse expressions on the attributes that matter.
- A `copy` loop is one resource, and a `condition` is not applied.
- A linked template fails the input, because its contents live at a URL. `existing` references are skipped, because they declare nothing.

### A check that selects nothing

`no checks selected` exits `0`, as it does for a plan. A misspelled target compiles and is then never evaluated. Look for the line, or check `verdicts` in the report, when you add a decision.

### Where the data goes

Plan and template data stays where the command runs. The report holds the sha256 of the input as read, and verdict counts. It does not hold addresses, values, or messages.

## Check the result

Each `ipso check` command prints one line per violation and exits `1`, or prints `pass` and exits `0`. [`ipsofacto-io/examples`](https://github.com/ipsofacto-io/examples/tree/main/adapters) runs all four real tools on every pull request, with one example that passes and one that fails for each.

## Limits

A check that selects nothing passes, as [above](#a-check-that-selects-nothing). The limits of each format are in its section. The data stays in the file you passed. ipso does not call the cloud, so it doesn't see what someone changes there by hand.

## Next

Start with [Write a decision](#write-a-decision), then read the section for your tool: [Pulumi](#pulumi), [CloudFormation and CDK](#cloudformation-and-cdk) or [Bicep and ARM](#bicep-and-arm).
