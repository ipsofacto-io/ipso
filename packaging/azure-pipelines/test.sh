#!/usr/bin/env bash
# Proves the task script: a violation fails after the evidence exists, a clean plan passes,
# hostile inputs never run, and a bad hash leaves no binary.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
pack="$(cd "$(dirname "$0")" && pwd)"
task="${pack}/task"
fixture="${pack}/testdata/fixture"

if [[ -z "${IPSO_BIN:-}" ]]; then
  bindir="$(mktemp -d)"
  IPSO_BIN="${bindir}/ipso"
  (cd "$root" && CGO_ENABLED=0 go build -trimpath -o "$IPSO_BIN" ./cmd/ipso)
fi
[[ -f "$IPSO_BIN" && -x "$IPSO_BIN" ]] || {
  echo "the ipso binary is missing or not executable" >&2
  exit 1
}

base="$(mktemp -d)"
stdout="${base}/stdout"
stderr="${base}/stderr"
work=""
status=0

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

run() {
  status=0
  set +e
  "$@" >"$stdout" 2>"$stderr"
  status=$?
  set -e
}

fresh() {
  work="$(mktemp -d "${base}/work.XXXXXX")"
  cp -R "${fixture}/." "$work/"
}

enter() {
  cd "$work"
}

evidence_of() {
  sed -n 's/^##vso\[task.setvariable variable=evidenceDir;isOutput=true\]//p' "$stdout"
}

refuse_address() {
  if grep -q aws_s3_bucket "$1/report.json" "$1/ipso.sarif"; then
    fail "a resource address reached the evidence"
  fi
}

expect_result() {
  python3 - "$1" "$2" <<'PY'
import json
import sys
report = json.load(open(sys.argv[1]))
got = report["verdicts"][0]["result"]
if got != sys.argv[2]:
    raise SystemExit("result is %s" % got)
PY
}

# A binary that records it was executed.
marker="${base}/ran"
cat >"${base}/touchbin" <<EOF
#!/bin/sh
: > '${marker}'
exit 0
EOF
chmod 0755 "${base}/touchbin"

# curl that writes a bad archive and, when asked, records that it ran.
mkdir -p "${base}/bin"
cat >"${base}/bin/curl" <<'EOF'
#!/bin/sh
out=""
prev=""
for arg in "$@"; do
  if [ "$prev" = "--output" ]; then
    out=$arg
  fi
  prev=$arg
done
if [ -n "${CURL_MARKER:-}" ]; then
  : >"$CURL_MARKER"
fi
if [ -n "$out" ]; then
  printf 'not-an-archive\n' >"$out"
fi
exit 0
EOF
chmod 0755 "${base}/bin/curl"

# Prints logging commands wherever the agent would find them, then runs the real CLI.
cat >"${base}/vso" <<EOF
#!/bin/sh
printf '\377\376%s\n' 'after a byte order mark'
printf '%s\n' '##vso[task.setvariable variable=pwned;]at the start'
printf '%s\n' ' ##vso[task.setvariable variable=pwned;]after a space'
printf '%s\n' 'bucket.##vso[task.setvariable variable=pwned;]in the middle'
printf '%s\n' '##vso[task.debug]one ##vso[task.setvariable variable=pwned;]and another'
printf '%s\n' '###vso[task.setvariable variable=pwned;]after three hashes'
printf '%s\n' '####vso[task.setvariable variable=pwned;]after four hashes'
printf '%s\n' '##VSO[task.setvariable variable=pwned;]in upper case'
printf 'text\r##vso[task.setvariable variable=pwned;]after a carriage return\n'
printf 'text \377 ##vso[task.setvariable variable=pwned;]after an invalid byte\n'
printf '#\302\255#vso[task.setvariable variable=pwned;]around a soft hyphen\n'
printf '%s\n' '＃＃vso[task.setvariable variable=pwned;]after two full-width hashes'
printf '%s\n' '＃#vso[task.setvariable variable=pwned;]after a full-width hash and a hash'
printf '%s\n' '#＃vso[task.setvariable variable=pwned;]after a hash and a full-width hash'
printf '%s\n' '＃＃＃vso[task.setvariable variable=pwned;]after three full-width hashes'
printf '＃\302\255＃vso[task.setvariable variable=pwned;]around a soft hyphen, in full width\n'
printf '%s\n' '##vso[task.setvariable variable=pwned;]on stderr' >&2
printf '%s\n' '##[error]a formatting line'
printf '%s\n' 'bucket.##[group]formatting in the middle'
printf '%s\n' '#vso[task.prependpath]/one/hash is no command'
printf '%s\n' 'ordinary output, check #1'
printf '%s\n' '決定 ＃12 と #3 に違反しています'
printf '%s\n' '項目＃１を確認してください'
exec '${IPSO_BIN}' "\$@"
EOF
chmod 0755 "${base}/vso"

# Records every invocation so a bundle can prove compile did not run.
cat >"${base}/record" <<EOF
#!/bin/sh
printf '%s\n' "\$1" >> '${base}/argv'
exit 0
EOF
chmod 0755 "${base}/record"

echo "failing plan"
fresh
enter
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${IPSO_BIN}" IPSO_COMMAND=plan IPSO_ARGS="plans/public.json" bash "${task}/check.sh"
[[ "$status" -ne 0 ]] || fail "a violating plan passed"
evidence="$(evidence_of)"
[[ -n "$evidence" && -f "${evidence}/report.json" && -f "${evidence}/ipso.sarif" ]] || fail "a violating plan wrote no evidence"
refuse_address "$evidence"
expect_result "${evidence}/report.json" fail
cd "$root"

echo "passing plan"
fresh
enter
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${IPSO_BIN}" IPSO_COMMAND=plan IPSO_ARGS="plans/private.json" bash "${task}/check.sh"
[[ "$status" -eq 0 ]] || fail "a clean plan failed: $(cat "$stderr")"
evidence="$(evidence_of)"
[[ -n "$evidence" && -f "${evidence}/report.json" && -f "${evidence}/ipso.sarif" ]] || fail "a clean plan wrote no evidence"
refuse_address "$evidence"
expect_result "${evidence}/report.json" pass
cd "$root"

echo "unknown command"
rm -f "$marker"
fresh
enter
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${base}/touchbin" IPSO_COMMAND='plan; touch pwned' bash "${task}/check.sh"
[[ "$status" -eq 2 ]] || fail "an unknown command exited ${status}"
[[ ! -e "$marker" && ! -e "${work}/pwned" ]] || fail "an unknown command ran"
cd "$root"

echo "owned flag"
rm -f "$marker"
fresh
enter
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${base}/touchbin" IPSO_COMMAND=plan IPSO_ARGS='plans/public.json --sarif elsewhere.sarif' bash "${task}/check.sh"
[[ "$status" -eq 2 ]] || fail "an owned flag exited ${status}"
[[ ! -e "$marker" && ! -e "${work}/elsewhere.sarif" ]] || fail "an owned flag ran"
cd "$root"

echo "command substitution"
fresh
enter
# The substitutions must stay literal text. The task splits them and must not run them.
# shellcheck disable=SC2016
literal='$(touch pwned) `touch pwned`'
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${IPSO_BIN}" IPSO_COMMAND=plan IPSO_ARGS="$literal" bash "${task}/check.sh"
[[ "$status" -ne 0 ]] || fail "command substitution was accepted"
[[ ! -e "${work}/pwned" ]] || fail "command substitution ran"
cd "$root"

echo "logging command"
fresh
enter
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${base}/vso" IPSO_COMMAND=plan IPSO_ARGS="plans/private.json" bash "${task}/check.sh"
[[ "$status" -eq 0 ]] || fail "the filtered check failed: $(cat "$stderr")"
# The agent takes ##vso[ anywhere in a line of either stream, so only the task's own three lines may hold it.
# An agent before 5.280.0 that is set to Japanese takes the full-width ＃ for a hash.
own='^##vso\[task\.setvariable variable=(evidenceDir|report|sarif);isOutput=true\]'
if cat "$stdout" "$stderr" | LC_ALL=C grep -a -i -E '(#|＃)(#|＃)(vso)?\[' | LC_ALL=C grep -a -v -E "$own"; then
  fail "a logging command from the binary reached the agent"
fi
[[ "$(LC_ALL=C grep -a -c -E "$own" "$stdout")" -eq 3 ]] || fail "the task did not set its three variables"
# The agent reads a log that starts with a byte order mark as UTF-16, so the task prints the first line itself.
read -r first <"$stdout"
[[ "$first" == 'ipso check plan' ]] || fail "the log starts with the output of the binary"
shown() {
  LC_ALL=C grep -a -F -x -e "$1" "$stdout" >/dev/null || fail "the log does not show: $1"
}
shown $'\377\376after a byte order mark'
shown '# #vso[task.setvariable variable=pwned;]at the start'
shown ' # #vso[task.setvariable variable=pwned;]after a space'
shown 'bucket.# #vso[task.setvariable variable=pwned;]in the middle'
shown '# #vso[task.debug]one # #vso[task.setvariable variable=pwned;]and another'
shown '# # #vso[task.setvariable variable=pwned;]after three hashes'
shown '# # # #vso[task.setvariable variable=pwned;]after four hashes'
shown '# #VSO[task.setvariable variable=pwned;]in upper case'
shown $'text\r# #vso[task.setvariable variable=pwned;]after a carriage return'
shown $'text \377 # #vso[task.setvariable variable=pwned;]after an invalid byte'
shown $'# \302\255#vso[task.setvariable variable=pwned;]around a soft hyphen'
shown '＃ ＃vso[task.setvariable variable=pwned;]after two full-width hashes'
shown '＃ #vso[task.setvariable variable=pwned;]after a full-width hash and a hash'
shown '# ＃vso[task.setvariable variable=pwned;]after a hash and a full-width hash'
shown '＃ ＃ ＃vso[task.setvariable variable=pwned;]after three full-width hashes'
shown $'＃ \302\255＃vso[task.setvariable variable=pwned;]around a soft hyphen, in full width'
shown '# #vso[task.setvariable variable=pwned;]on stderr'
shown '# #[error]a formatting line'
shown 'bucket.# #[group]formatting in the middle'
shown '#vso[task.prependpath]/one/hash is no command'
shown 'ordinary output, check #1'
shown '決定 ＃12 と #3 に違反しています'
shown '項目＃ １を確認してください'
cd "$root"

echo "windows"
rm -f "$marker"
run env AGENT_OS=Windows_NT IPSO_TEMP="${base}" IPSO_CLI_PATH="${base}/touchbin" IPSO_COMMAND=plan bash "${task}/check.sh"
[[ "$status" -eq 2 ]] || fail "Windows exited ${status}"
[[ ! -e "$marker" ]] || fail "Windows ran the binary"
grep -F 'ipso check runs on Linux and macOS agents' "$stderr" >/dev/null || fail "Windows gave no reason"

echo "bad version"
version_marker="${base}/curled"
rm -f "$version_marker"
run env -u AGENT_OS PATH="${base}/bin:${PATH}" CURL_MARKER="${version_marker}" IPSO_TEMP="${base}" IPSO_VERSION=9.9.9 bash "${task}/install.sh"
[[ "$status" -eq 2 ]] || fail "a different version exited ${status}"
[[ ! -e "$version_marker" ]] || fail "a different version downloaded"

echo "bad hash"
install_root="${base}/installs"
mkdir -p "$install_root"
run env -u AGENT_OS PATH="${base}/bin:${PATH}" IPSO_TEMP="${install_root}" IPSO_VERSION=0.8.0 bash "${task}/install.sh"
[[ "$status" -eq 2 ]] || fail "a bad hash exited ${status}"
if find "$install_root" -name ipso -type f | grep -q .; then
  fail "a bad hash left a binary"
fi
grep -F 'the archive hash does not match the pin' "$stderr" >/dev/null || fail "a bad hash gave no reason"

echo "default version is the pinned release"
# The pin stands in check.sh, index.js, task.json, install.sh, and checksums.txt. When one of them is
# left behind, the task stops before the download, and not at the bad archive of the fake curl.
expect_pinned() {
  [[ "$status" -eq 2 ]] || fail "the default version of $1 exited ${status}"
  grep -F 'the archive hash does not match the pin' "$stderr" >/dev/null || fail "the default version of $1 is not the pinned release: $(cat "$stderr")"
}
input_version="$(node -p 'require(process.argv[1]).inputs.find((input) => input.name === "version").defaultValue' "${task}/task.json")"
fresh
enter
run env -u AGENT_OS -u IPSO_VERSION PATH="${base}/bin:${PATH}" IPSO_TEMP="${base}" IPSO_COMMAND=snyk bash "${task}/check.sh"
expect_pinned check.sh
run env -u AGENT_OS PATH="${base}/bin:${PATH}" AGENT_TEMPDIRECTORY="${base}" INPUT_COMMAND=snyk node "${task}/index.js"
expect_pinned index.js
run env -u AGENT_OS PATH="${base}/bin:${PATH}" AGENT_TEMPDIRECTORY="${base}" INPUT_COMMAND=snyk INPUT_VERSION="$input_version" node "${task}/index.js"
expect_pinned task.json
cd "$root"

echo "bundle skips compile"
: >"${base}/argv"
fresh
enter
run env -u AGENT_OS IPSO_TEMP="${base}" IPSO_CLI_PATH="${base}/record" IPSO_COMMAND=plan IPSO_ARGS='--bundle layout' bash "${task}/check.sh"
if grep -q '^compile$' "${base}/argv"; then
  fail "compile ran for a bundle"
fi
grep -q '^check$' "${base}/argv" || fail "the bundle path did not check"
cd "$root"

echo "node handler"
fresh
enter
run env -u AGENT_OS AGENT_TEMPDIRECTORY="${base}" INPUT_COMMAND=plan INPUT_ARGS="plans/public.json" INPUT_CLI-PATH="${IPSO_BIN}" node "${task}/index.js"
[[ "$status" -ne 0 ]] || fail "the handler accepted a violating plan"
evidence="$(evidence_of)"
[[ -n "$evidence" && -f "${evidence}/report.json" && -f "${evidence}/ipso.sarif" ]] || fail "the handler wrote no evidence"
refuse_address "$evidence"
cd "$root"

echo "node windows"
rm -f "$marker"
run env AGENT_OS=Windows_NT AGENT_TEMPDIRECTORY="${base}" INPUT_COMMAND=plan INPUT_CLI-PATH="${base}/touchbin" node "${task}/index.js"
[[ "$status" -eq 2 ]] || fail "the handler accepted Windows with exit ${status}"
[[ ! -e "$marker" ]] || fail "the handler ran on Windows"
grep -F 'ipso check runs on Linux and macOS agents' "$stderr" >/dev/null || fail "the handler gave no Windows reason"

echo "ok"
