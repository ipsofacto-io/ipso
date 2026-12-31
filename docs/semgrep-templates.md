# Semgrep templates

## Context

Tom, a backend developer in an online shop, adds delivery prices to the checkout. One line of Python asks the carrier's service for a quote. It's fast in every test. On a busy Saturday the carrier's service stops answering, and the checkout stops with it.

## Problem

`requests` waits for an answer without a time limit unless you give it one, so every customer who reached that line kept a worker busy. The team knew that. It's in the notes of the last incident: every outgoing call has a timeout. But a decision about source code needs a rule, or it depends on who reviews. Writing that rule by hand repeats a pattern the CLI already ships.

## Before you start

`ipso check semgrep` needs Semgrep on `PATH`, in the version that [the CLI reference](cli-reference.md) names. Severity follows the check mode. The languages column is what the rule analyzes.

## Solution

A check with `engine: semgrep` and `ref: ipso:<id>` compiles one of these templates. Each template is one Semgrep rule. The output below comes from a run by hand with the pinned Semgrep.

### 1. James: name the template in the decision

James, a staff engineer, writes the lesson down as a decision. The rule is already in [the table](#templates):

```yaml
checks:
  - engine: semgrep
    ref: ipso:python/requests-timeout
```

### 2. Tom: check the code

This is Tom's line in `shop/shipping.py`:

```python
requests.get("https://rates.example.com/v1/quote", params={"order": order_id})
```

```bash
ipso compile
ipso check semgrep shop
```

```text
docs/decisions/requests-timeout.md: checks[0] (semgrep): compiled 1 artifact
requests-timeout: checks[0] (block): python.requests-timeout shop/shipping.py:5
```

The check exits `1` and names the file and the line. Tom adds `timeout=3`:

```text
requests-timeout: checks[0] (block): pass
```

Next time the carrier is slow, the call gives up after three seconds without an answer, and the checkout can show a standard price.

### Templates

| id | title | languages |
| --- | --- | --- |
| `go/http-client-timeout` | Go HTTP clients set a timeout | go |
| `go/sql-no-string-query` | Go SQL queries use placeholders | go |
| `go/use-slog` | Go logging uses slog | go |
| `java/no-system-out` | Java logging does not use System.out | java |
| `java/sql-no-string-query` | Java SQL queries use placeholders | java |
| `javascript/no-eval` | JavaScript and TypeScript do not evaluate strings | javascript, typescript |
| `javascript/no-inner-html` | JavaScript and TypeScript do not assign innerHTML | javascript, typescript |
| `python/no-pickle` | Python deserialization does not use pickle | python |
| `python/no-shell-true` | Application code must not call a shell with a string | python |
| `python/requests-timeout` | Python HTTP requests set a timeout | python |

## Check the result

`ipso check semgrep` runs the compiled rule. A match follows the check mode.

## Limits

A template covers the languages in its row. It is not a custom Semgrep rule, and it does not run a scanner other than Semgrep.

## Next

A hand-written ESLint file is [eslint-rules.md](eslint-rules.md). See working Semgrep template examples in the [`ipsofacto-io/examples` TypeScript](https://github.com/ipsofacto-io/examples/tree/main/typescript) and [JVM](https://github.com/ipsofacto-io/examples/tree/main/jvm) folders. The command is in the [CLI reference](cli-reference.md).
