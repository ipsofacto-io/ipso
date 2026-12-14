#!/usr/bin/env bash
set -euo pipefail

# Deterministic shell assertions for the IPSO quickstart and first-hook tutorials.
# Extracts the fenced EDR and Rego samples straight from the MDX source files so
# CI fails immediately whenever tutorial copy drifts from CLI behavior.

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
QUICKSTART_MDX="${REPO_ROOT}/docs-site/content/docs/tutorials/quickstart.mdx"
FIRST_HOOK_MDX="${REPO_ROOT}/docs-site/content/docs/tutorials/first-hook.mdx"

for file in "$QUICKSTART_MDX" "$FIRST_HOOK_MDX"; do
  if [[ ! -f "$file" ]]; then
    echo "missing tutorial source: $file" >&2
    exit 1
  fi
done

TMP_ROOT="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_ROOT"
}
trap cleanup EXIT

# Use IPSO_BIN when provided, otherwise build cmd/ipso from the current tree.
if [[ -n "${IPSO_BIN:-}" ]]; then
  IPSO="$IPSO_BIN"
else
  IPSO="${TMP_ROOT}/ipso"
  (cd "$REPO_ROOT" && go build -o "$IPSO" ./cmd/ipso)
fi

# Extract the first fenced block of the requested language and strip its fence indent.
extract_fence() {
  local file="$1"
  local lang="$2"
  awk -v lang="$lang" '
    BEGIN { in_block = 0; found = 0; indent = 0 }
    !found && $0 ~ "^[ ]*```" lang "$" {
      match($0, /^[ ]*/)
      indent = RLENGTH
      in_block = 1
      found = 1
      next
    }
    in_block && $0 ~ "^[ ]*```$" {
      exit 0
    }
    in_block {
      if (indent > 0 && substr($0, 1, indent) == sprintf("%*s", indent, "")) {
        print substr($0, indent + 1)
      } else {
        print $0
      }
    }
    END {
      if (!found) exit 2
    }
  ' "$file"
}

assert_contains() {
  local haystack="$1"
  local needle="$2"
  local label="$3"
  if [[ "$haystack" != *"$needle"* ]]; then
    echo "FAIL (${label}): expected output to contain: ${needle}" >&2
    echo "Actual output:" >&2
    echo "$haystack" >&2
    exit 1
  fi
}

echo "==> Testing quickstart tutorial (${QUICKSTART_MDX})"
QS_DIR="${TMP_ROOT}/quickstart"
mkdir -p "$QS_DIR"
(
  cd "$QS_DIR"
  git init -q

  out="$("$IPSO" init)"
  assert_contains "$out" "wrote .ipso/config.yaml" "quickstart first ipso init"

  out="$("$IPSO" init)"
  assert_contains "$out" ".ipso/config.yaml already exists" "quickstart repeat ipso init"

  out="$("$IPSO" check)"
  assert_contains "$out" "no EDR files found" "quickstart empty-glob check"

  mkdir -p docs/decisions
  extract_fence "$QUICKSTART_MDX" "md" > docs/decisions/money-is-int64.md

  out="$("$IPSO" check)"
  assert_contains "$out" "docs/decisions/money-is-int64.md: ok" "quickstart sample ipso check"
)
echo "PASS: quickstart"

echo "==> Testing first-hook tutorial (${FIRST_HOOK_MDX})"
FH_DIR="${TMP_ROOT}/first-hook"
mkdir -p "$FH_DIR"
(
  cd "$FH_DIR"
  git init -q
  "$IPSO" init >/dev/null

  mkdir -p docs/decisions policy
  extract_fence "$FIRST_HOOK_MDX" "md" > docs/decisions/money-is-int64.md
  extract_fence "$FIRST_HOOK_MDX" "rego" > policy/no-float.rego

  out="$("$IPSO" check)"
  assert_contains "$out" "docs/decisions/money-is-int64.md: ok" "first-hook ipso check"

  out="$("$IPSO" compile)"
  assert_contains "$out" "compiled 1 artifact" "first-hook ipso compile"

  # Claude Code PreToolUse: violating float64 edit must deny.
  deny_payload='{"tool_name":"Write","tool_input":{"file_path":"services/pay.go","content":"package pay\nvar amount float64\n"}}'
  out="$(printf '%s' "$deny_payload" | "$IPSO" hook claude-code PreToolUse)"
  assert_contains "$out" '"permissionDecision":"deny"' "first-hook claude deny decision"
  assert_contains "$out" 'money is a float' "first-hook claude deny reason"

  # Claude Code PreToolUse: clean int64 edit must stay silent.
  clean_payload='{"tool_name":"Write","tool_input":{"file_path":"services/pay.go","content":"package pay\nvar amount int64\n"}}'
  out="$(printf '%s' "$clean_payload" | "$IPSO" hook claude-code PreToolUse)"
  if [[ -n "$out" ]]; then
    echo "FAIL (first-hook claude clean edit): expected empty stdout, got: $out" >&2
    exit 1
  fi

  # Cursor preToolUse: violating float64 denies with permission field; clean edit prints {}.
  out="$(printf '%s' "$deny_payload" | "$IPSO" hook cursor preToolUse)"
  assert_contains "$out" '"permission":"deny"' "first-hook cursor deny decision"

  out="$(printf '%s' "$clean_payload" | "$IPSO" hook cursor preToolUse)"
  assert_contains "$out" '{}' "first-hook cursor clean edit"
)
echo "PASS: first-hook"
