#!/usr/bin/env bash
# Validates the decision files, compiles them, and runs one engine check. A failed check still
# leaves the report and the SARIF file, then exits with that check's code. Usage errors exit 2
# before ipso runs. ipso's own output is filtered so a logging command cannot be emitted.
# The agent runs ##vso[area.action] wherever it stands in a line of stdout or stderr, and a
# carriage return ends a line too. The prefix needs both hashes and lower case. ##[ runs nothing,
# it only formats the line in the log.
set -euo pipefail

fail() {
  echo "##vso[task.logissue type=error]$1" >&2
  exit 2
}

# A pipeline that maps System.AccessToken, or a PAT, into this task must not hand it to the
# repository code ipso and the engines run.
unset SYSTEM_ACCESSTOKEN AZURE_DEVOPS_EXT_PAT AZURE_DEVOPS_PAT

case "${AGENT_OS:-}" in
  Windows_NT) fail "ipso check runs on Linux and macOS agents" ;;
esac
case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN* | Windows*) fail "ipso check runs on Linux and macOS agents" ;;
esac

[[ "${IPSO_TEMP:-}" =~ ^[A-Za-z0-9._/-]+$ ]] || fail "IPSO_TEMP is missing or not a safe path"

case "${IPSO_COMMAND:-}" in
  plan | ci | checkov | snyk | wiz | sonarqube | dependabot | pulumi | cloudformation | arm | depcruise | semgrep | archunit | importlinter | kyverno | gatekeeper | eslint) ;;
  *) fail "command must be plan, ci, checkov, snyk, wiz, sonarqube, dependabot, pulumi, cloudformation, arm, depcruise, semgrep, archunit, importlinter, kyverno, gatekeeper, or eslint" ;;
esac

args=()
if [[ -n "${IPSO_ARGS:-}" ]]; then
  # With no delimiter, read reaches end of input and returns 1, which is expected here.
  read -r -d '' -a args <<<"${IPSO_ARGS}" || true
fi
compile=true
for arg in ${args[@]+"${args[@]}"}; do
  case "${arg}" in
    --report | --report=* | --sarif | --sarif=*)
      fail "args cannot set --report or --sarif, the task writes those files"
      ;;
    --env | --env=* | --input | --input=*)
      fail "args cannot set --env or --input, use the env and input inputs"
      ;;
    --bundle | --bundle=*) compile=false ;;
  esac
done

here="$(cd "$(dirname "$0")" && pwd)"
if [[ -n "${IPSO_CLI_PATH:-}" ]]; then
  bin="${IPSO_CLI_PATH}"
else
  export IPSO_VERSION="${IPSO_VERSION:-0.8.0}"
  bin="$(bash "${here}/install.sh")"
fi
[[ -f "$bin" && -x "$bin" ]] || fail "the ipso binary is missing or not executable"

evidence="$(mktemp -d "${IPSO_TEMP}/ipso-evidence.XXXXXX")"
report="${evidence}/report.json"
sarif="${evidence}/ipso.sarif"
[[ "$evidence" =~ ^[A-Za-z0-9._/-]+$ ]] || fail "the evidence path is not safe to publish"

# Puts a space after a hash when another hash or a byte outside printable ASCII follows, so that
# ##vso[ and ##[ are nowhere in a line and the text stays readable. Agents before 5.280.0 search
# for ##vso[ by the rules of the job's language: they skip invisible characters, so any byte
# outside printable ASCII counts, and in Japanese the full-width ＃ is the same as #. The second
# pass splits what the first leaves of a longer run. The agent's own pause command is no option,
# it exists only since 5.281.1. This is sed because bash 3.2 takes minutes to do it in a long line.
filter() {
  local rule='s/(#|＃)(#|[^ -~])/\1 \2/g'
  LC_ALL=C sed -E -e "$rule" -e "$rule"
}

run_ipso() {
  set +e
  "$@" 2>&1 | filter
  ipso_status="${PIPESTATUS[0]}"
  set -e
  return "$ipso_status"
}

flags=(--report "$report" --sarif "$sarif")
if [[ -n "${IPSO_ENV:-}" ]]; then
  flags+=(--env "${IPSO_ENV}")
fi
if [[ -n "${IPSO_INPUT:-}" ]]; then
  flags+=(--input "${IPSO_INPUT}")
fi

# The log starts with a line of the task's own. The agent looks for a byte order mark in the first
# bytes, and after one it would read the rest as UTF-16, where the filter does not find the hashes.
printf 'ipso check %s\n' "$IPSO_COMMAND"

code=0
run_ipso "$bin" check || code=$?
if [[ "$code" -eq 0 && "$compile" == true ]]; then
  run_ipso "$bin" compile || code=$?
fi
if [[ "$code" -eq 0 ]]; then
  run_ipso "$bin" check "$IPSO_COMMAND" ${args[@]+"${args[@]}"} "${flags[@]}" || code=$?
fi

if [[ -f "$report" || -f "$sarif" ]]; then
  printf '##vso[task.setvariable variable=evidenceDir;isOutput=true]%s\n' "$evidence"
  [[ -f "$report" ]] && printf '##vso[task.setvariable variable=report;isOutput=true]%s\n' "$report"
  [[ -f "$sarif" ]] && printf '##vso[task.setvariable variable=sarif;isOutput=true]%s\n' "$sarif"
fi

if [[ "$code" -ne 0 ]]; then
  printf '##vso[task.logissue type=error]ipso did not pass, exit code %s\n' "$code" >&2
  exit "$code"
fi
[[ -f "$report" && -f "$sarif" ]] || fail "the check wrote no evidence"
