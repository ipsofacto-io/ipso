# ESLint rule file

## Context

Tom, a backend developer in an online shop, tidies up the orders service and drops an `await` by accident. ESLint warns about the line. It's late, the warning looks like noise, and Tom silences it with a comment. The tests pass, because in the tests the payment always succeeds.

## Problem

In production a payment fails now and then. The order is confirmed anyway, because the code never waited for the answer, and Emma hears about it from customers. The team did have a rule. But a repository ESLint config, an inline disable, or a suppressions file can turn off the rule the decision requires, and nobody notices one more comment in a diff.

## Before you start

`target` is required and is `javascript` or `typescript`. `eslint` on `PATH` must be the pinned install outside the repository, as Evaluating with ipso describes.

## Solution

`engine: eslint` reads one JSON file named by `ref` and writes `eslint.config.mjs`. Compile does not run Node.js. `target` is required and is `javascript` or `typescript`. Severity follows the check mode: `block` becomes `error`, and `warn` and `advise` become `warn`.

The generated config sets `noInlineConfig`, so an `eslint-disable` comment cannot turn a rule off. For `typescript` it imports `typescript-eslint` and sets `parserOptions.tsconfigRootDir` to the working directory. The output below comes from the [`typescript` example](https://github.com/ipsofacto-io/examples/tree/main/typescript), with the pinned ESLint.

### 1. Emma: give the decision a rule

Emma owns the payments code and writes down that every Promise is awaited or handled. The decision points to a rule file:

```yaml
checks:
  - engine: eslint
    target: typescript
    ref: rules/eslint.json
```

`rules/eslint.json` has one rule, the one shown under [File](#file).

### 2. Tom: silence the warning

This is the line, with Tom's comment above it:

```ts
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  chargeOrder(orderId, totalCents);
```

### 3. CI: check it anyway

```bash
ipso compile
ipso check eslint services
```

```text
no-floating-promises: checks[0] (block): @typescript-eslint/no-floating-promises services/orders/index.ts:7:3: Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator.
```

The comment made no difference, and the command exits `1`. Tom removes it and puts the `await` back:

```text
no-floating-promises: checks[0] (block): pass
```

A failed payment now fails the order, where the code can handle it.

### File

`files` is a list of glob patterns. `ignores` is optional. A pattern is not absolute, does not start with `!`, and does not contain `..`.

`rules` is an object. A rule id is a non-deprecated ESLint core rule. `typescript` also allows a non-deprecated `@typescript-eslint` rule. A value is `error` or `warn`, or an array whose first item is one of those and whose remaining items are the rule options. `off` is rejected. Compile replaces the severity from the check mode.

```json
{
  "files": ["services/**/*.ts"],
  "rules": {
    "@typescript-eslint/no-floating-promises": "error"
  }
}
```

### Evaluating with ipso

`ipso check eslint <path>... [--env name] [--report file]` runs every in-force `eslint` check. Each path is a file or directory in the repository, relative and slash-separated. ipso takes the verified `eslint.config.mjs`, reads it back into its rule data, compiles that data again, and refuses the check when the bytes differ. It then runs `eslint` from `PATH` from the repository root with that config and a suppressions file that holds `{}`. A repository `eslint.config.js`, an `eslint-suppressions.json`, and `eslint-disable` or `eslint` comments have no effect. Severity follows the check mode, and an in-force waiver turns a failure into a waiver. An error is never waived.

`eslint` must be `<dir>/node_modules/.bin/eslint` with `eslint` at 10.13.0 next to it, and for a `typescript` check `typescript-eslint` at 8.72.1 and `typescript` at 6.0.3 in the same `node_modules`. That directory must be outside the repository, for example from `npm ci --ignore-scripts` of a lockfile the runner owns, with `node_modules/.bin` on `PATH`. ipso writes each check's config below `<dir>/node_modules/.ipso-eslint-*` for the run, so the config imports `typescript-eslint` from that install, and removes it afterwards. A file that ESLint cannot parse, including a TypeScript file that no `tsconfig.json` includes, fails the check. So does a run that lints no file.

### Running ESLint by hand

Run from the repository root, with `typescript-eslint` installed where the config file can import it. The compiled check for decision `<decision-id>` and check index `<index>` is `.ipso/build/<decision-id>/<index>/eslint.config.mjs`. Pass `--suppressions-location` pointing at a file that holds `{}` so a repository `eslint-suppressions.json` is not applied. ESLint parses that file as JSON, so a zero-byte file fails.

```text
eslint --config .ipso/build/<decision-id>/<index>/eslint.config.mjs --suppressions-location <suppressions.json>
```

## Check the result

`ipso check eslint` refuses the check when the verified config bytes differ, and a repository `eslint.config.js`, an `eslint-suppressions.json`, and `eslint-disable` comments have no effect.

## Limits

Severity follows the check mode: `block` becomes `error`, and `warn` and `advise` become `warn`. `off` is rejected. A file ESLint cannot parse fails the check.

The check makes sure that the code waits for the payment. What the code does when the payment fails is up to its author.

## Next

Running the compiled config by hand is under [Running ESLint by hand](#running-eslint-by-hand). See a working ESLint check in the [`ipsofacto-io/examples` TypeScript example](https://github.com/ipsofacto-io/examples/tree/main/typescript). ArchUnit is [archunit-rules.md](archunit-rules.md).
