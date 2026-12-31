# Model checks

## Context

A customer of an online shop asks for a refund and gets this message: “ledger-db-2 timed out”. The customer writes to support, and support forwards it to Emma, a payments developer. The message helped nobody, and it told a stranger what the shop calls its ledger database.

The team decides that messages to customers never name an internal system.

## Problem

Emma can't write a rule for that. Nobody can list every internal name, and a list of forbidden words misses the one that somebody adds next week. A check with `engine: llm` asks a model to judge the input instead.

A model can judge text that no pattern describes. It can also word its answer differently from one run to the next, miss a violation or reject a correct message. Before it can stop a change, the team needs to know what it rejected, which model answered and where the input went.

## Before you start

Use a rule when you can write one. A [Semgrep](semgrep-templates.md), [ESLint](eslint-rules.md) or Rego check runs offline and gives the same input the same answer. Keep a model check for what takes judgment.

You need ipso 0.8.1 or later and a model: on your own machine, behind an endpoint you choose, or through a control plane that allows model checks. The output below comes from Ministral 3 3B Instruct running on a laptop.

## Solution

ipso sends the input and your question to a model, and counts a rejection only if the model quotes words that are in the input. Emma writes the decision and the question, runs the check, and corrects the question when the model gets it wrong.

### Write the decision

Emma writes the record like any other. Its check points to the file that holds the question for the model.

```markdown
---
edr: 1
id: 01MAS4XSC1B40BQVBG5VX4R0N3
slug: customer-messages-hide-internals
title: Keep internal systems out of customer messages
status: accepted
owner: team:support
scope:
  - org: acme
    repo: acme/payments
valid_from: 2026-12-01
valid_to: null
review_by: 2027-06-01
supersedes: []
criticality: blocking
checks:
  - engine: llm
    target: text
    ref: .ipso/checks/customer-messages.llm.json
    mode: block
waivers: []
sources:
  - type: pr
    url: https://github.com/acme/payments/pull/42
tags: [copy, support]
---

# Keep internal systems out of customer messages

## Context

A failed refund showed customers the name of our ledger database. It didn't help them, and it told strangers how the system is built.

## Decision

A message shown to a customer says what happened and what to do next. It never names an internal system.

## Alternatives considered

- A list of forbidden words. It misses every name nobody thought to add.

## Consequences

Support, product and engineering write messages against the same record. Details stay in the logs.

## Verification

A model reads the message file and must quote the words it rejects.
```

`mode: block` makes a rejection fail the command. With `warn` or `advise` the command prints the same line and exits `0`.

### Write the question

The question says what to reject and what's fine. Emma saves this file as `.ipso/checks/customer-messages.llm.json`:

```json
{
  "version": 1,
  "target": "text",
  "rubric": "A message shown to a customer must not name an internal system, such as a host, database, service or queue. Reject a message only if it names one, and quote that name. An error code on its own is fine.",
  "fixtures": [
    {
      "id": "says-what-to-do",
      "expect": "allow",
      "input": "We can't open your cart right now. Try again in a few minutes."
    },
    {
      "id": "names-a-cache",
      "expect": "deny",
      "input": "Checkout is unavailable: redis-cart-01 refused the connection."
    }
  ]
}
```

| Field | What it holds |
| --- | --- |
| `target` | `text`, `diff`, `terraform-plan`, `kubernetes-manifest` or `json-snapshot`. It must match the `target` in the decision. |
| `rubric` | The question for the model, up to 4,000 characters. |
| `fixtures` | Up to 50 examples to accept (`allow`) or reject (`deny`). Each needs a kebab-case `id`. |
| `max_input_bytes` | Optional. A lower limit for the size of the input. |

The examples are sent with the question to show the model what you mean. ipso doesn't test the model against them. `mode: block` needs at least one example of each kind, or `ipso compile` stops with `llm-fixtures-required`.

### Run it

The shop keeps its messages in a file, `messages.txt`. The second line is the one the customer got:

```text
refund.pending: Your refund is on its way. It can take up to five days.
refund.failed: ledger-db-2 timed out
```

Emma starts a model server that supports the chat completions API. This example uses [llama.cpp](https://github.com/ggml-org/llama.cpp) and listens only on your machine:

```bash
llama-server --host 127.0.0.1 --port 8080 --model Ministral-3-3B-Instruct-2512-Q4_K_M.gguf --alias ministral-3-3b-instruct-2512
```

Then compile the decision and run the check:

```bash
ipso compile
ipso check llm messages.txt --llm-url http://127.0.0.1:8080 --llm-model ministral-3-3b-instruct-2512
```

The model quotes the internal name, and the command exits `1`:

```text
customer-messages-hide-internals: checks[0] (block): Message contains an internal system name (database) that violates the decision rubric. (quote: "ledger-db-2") [AI-generated: model=ministral-3-3b-instruct-2512 prompt=llm-check-v1]
  [AI-generated] customer-messages-hide-internals#0 model=ministral-3-3b-instruct-2512 prompt=llm-check-v1
```

Emma changes the second line to `refund.failed: Try again in a few minutes`, and the command exits `0`:

```text
customer-messages-hide-internals: checks[0] (block): pass
  [AI-generated] customer-messages-hide-internals#0 model=ministral-3-3b-instruct-2512 prompt=llm-check-v1
```

Compile again whenever the question changes. The command reads the compiled copy, not the JSON file.

### Choose where the model runs

| Model | Options | Where the input goes |
| --- | --- | --- |
| On your machine | `--llm-url http://127.0.0.1:8080 --llm-model <id>` | To the local server. Nothing leaves the machine. |
| Behind an endpoint | `--llm-url https://<host> --llm-model <id>`, with the key in `IPSO_LLM_API_KEY` | To that endpoint. The control plane isn't involved. |
| Through a control plane | `--server <url>`, or the session from `ipso login` | To the control plane, which passes it to the model it is configured with. An admin has to allow model checks first. |

In all three cases ipso sends the question as you wrote it, the examples and the input. It removes known secret patterns from the examples and the input only. Away from your machine, `--llm-url` needs `https` and a public address, and `--server` needs `https`. Redirects are refused.

### Run it in CI

On Emma's laptop the check helps Emma. To cover everyone who edits the messages, run the same command in a CI job and keep the key in the CI secret store. A rejection stops a merge only if the repository requires that job to pass.

Agent hooks don't run model checks, because they make no network calls. `ipso rules generate` still gives agents the text of the decision before they write, unless the record is tagged `sensitive`.

### When the model gets it wrong

The last sentence of the rubric wasn't there at first. Without it, the same model rejected this correct message five times out of five:

```text
Something went wrong on our side, error 5031. Try again later.
```

It took `error 5031` for an internal system. Adding a similar message as an accepted example didn't change the verdict. Adding "An error code on its own is fine." to the rubric did: the message passed ten times out of ten, and the one that names `ledger-db-2` still failed.

Keep the messages the model got wrong. Check them again after you change the question or the model.

## Check the result

| Output | Exit code | What it means |
| --- | --- | --- |
| `pass` | `0` | The model found nothing to reject. A pass carries no quote. |
| A message with a `quote` | `1` with `mode: block`, `0` with `warn` or `advise` | The model rejected those words, and ipso found the exact text in the input. |
| `error` | `1` in every mode | There is no verdict: the quote isn't in the input, the answer isn't valid or the model didn't answer within 60 seconds. |

The output names the model and the prompt version, marked `[AI-generated]`. `--report <file>` saves the verdict, the model and a hash of the redacted input, without the text or the quote. `--sarif <file>` writes the result for code scanning.

## Limits

- The answer can vary. Repeated runs on one file gave the same verdict and the same quote, but not always the same explanation.
- A pass isn't proof. A model can miss a violation.
- A quote shows which words were rejected. It doesn't show that rejecting them was right.
- Redaction works on patterns, so it can miss a secret. It doesn't recognize customer data or host names. Don't run the check on a file that can hold secrets.
- The input can contain instructions aimed at the model, for example to get a pass. ipso tells the model to treat the input as data, which lowers that risk but doesn't remove it.
- An input over 512 KiB is refused.

`engine: llm-advisory` is a different check. Only a control plane runs it, on pull requests, and it never blocks.

## Next

Read [what each command sends](security.md#network-and-offline-guarantees) before you use a remote endpoint. When a pattern can describe the decision, start from the [Semgrep templates](semgrep-templates.md) or the [ESLint rules](eslint-rules.md).
