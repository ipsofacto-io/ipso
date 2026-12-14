# Semgrep templates

## Context

A check with `engine: semgrep` and `ref: ipso:<id>` compiles one of these templates. Each template is one Semgrep rule.

## Problem

A decision about source code needs a rule. Writing that rule by hand repeats a pattern the CLI already ships.

## Before you start

Severity follows the check mode. The languages column is what the rule analyzes.

## Solution

A check with `engine: semgrep` and `ref: ipso:<id>` compiles one of these templates. Severity follows the check mode. Each template is one Semgrep rule.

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

A hand-written ESLint file is [eslint-rules.md](eslint-rules.md). See working Semgrep template examples in the [`ipsofacto-io/examples` TypeScript](https://github.com/ipsofacto-io/examples/tree/main/typescript) and [JVM](https://github.com/ipsofacto-io/examples/tree/main/jvm) folders. The command is in the CLI reference.
