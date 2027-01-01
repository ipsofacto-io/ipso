# CLI telemetry policy

## When you need this

**Situation:** Sarah, a security engineer, reviews every tool that runs on the company's laptops and CI runners. Tom, a backend developer, has asked for ipso.

**Problem:** Many command-line tools report how they are used, and some turn that on without asking. Sarah needs to know what ipso reports, who receives it and how to switch it off.

**Solution:** ipso has no telemetry, so there is nothing to switch off. This page says what that covers and what would have to change first.

**Steps:**

1. Read [what the CLI sends today](#what-the-cli-sends-today).
2. Check the commands that [use the network to do their job](#commands-that-use-the-network).
3. Keep `DO_NOT_TRACK=1` in the company profile if it's already there. ipso sends no usage data with or without it.

## What the CLI sends today

Nothing about its use. The `ipso` command does not collect or send usage data, crash reports or identifiers, and it does not check for updates. That holds on a laptop, in CI and inside an agent hook.

- There is no `ipso telemetry` command and no setting to turn on.
- `DO_NOT_TRACK` changes nothing, because no usage data is sent with any value of it.
- A test in the repository fails when a new source file of the CLI imports a network package, so that file can't go in without a review. A new request in a file that already uses the network, or from a tool that ipso starts, is for the code review to catch.

GitHub counts how often each release file is downloaded, and the project can read that total. It comes from GitHub, not from the CLI.

## Commands that use the network

Some commands contact a service because that is their job, such as `ipso login`, `ipso premise check` and `ipso check llm`. They contact the server or the model you configured, or the public address written in a decision. None of them adds usage data. [Network and offline guarantees](security.md#network-and-offline-guarantees) lists every one and what it sends.

ipso also starts other tools, such as Semgrep and Helm. `ipso check semgrep` turns off the metrics and the version check of Semgrep. For every other tool, its own policy applies.

The control plane is a separate program. It exports traces and metrics only to a collector that its operator names.

## If this ever changes

Usage data could show which commands matter. If the project ever adds it to the CLI, these rules hold:

1. It is off until a person runs `ipso telemetry enable`. An update never turns it on, and no prompt asks for it.
2. `DO_NOT_TRACK=1` wins over that choice.
3. This page changes before the release that adds it, and the changelog of that release says so.
4. An event holds these fields and no others:

```json
{
  "schema": 1,
  "install_id": "3f0c9a52-7d1e-4b86-9c27-5e8a14d6b0f3",
  "command": "check semgrep",
  "ipso_version": "1.4.0",
  "duration_ms": 412
}
```

This is an example. **The CLI does not send it today.**

| Field | Meaning |
| --- | --- |
| `schema` | The version of this format |
| `install_id` | A random number made when a person turns telemetry on. It is not derived from the machine, the account or the repository, and turning telemetry off deletes it |
| `command` | The name of the command, without its arguments |
| `ipso_version` | The version of ipso |
| `duration_ms` | How long the command took |

An event never holds a path, a file name, code, a repository or organization name, the title or text of a decision, the result of a check, an error message, a user name or an email address. `install_id` still tells one installation from another, so the data would be pseudonymous, not anonymous.

## Questions

Ask in [GitHub Discussions](https://github.com/ipsofacto-io/ipso/discussions). If you see ipso contact an address this page doesn't explain, report it privately as the [security policy](https://github.com/ipsofacto-io/.github/blob/main/SECURITY.md) describes.
