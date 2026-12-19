#!/usr/bin/env bash
set -euo pipefail

sha="${1:?commit sha required}"
ignore_prefix="${2:?ignore prefix required}"
required_json="${3:?required check names json required}"
deadline_seconds="${4:-2100}"

sleep 30
deadline=$((SECONDS + deadline_seconds))
stable=0

while true; do
  if (( SECONDS >= deadline )); then
    echo "timed out waiting for checks on ${sha}" >&2
    exit 1
  fi

  mapfile -t rows < <(gh api --paginate "repos/${GITHUB_REPOSITORY}/commits/${sha}/check-runs?per_page=100&filter=latest&app_id=15368" --jq '.check_runs[] | [.name, .status, (.conclusion // "")] | @tsv')

  pending=0
  failed=0
  declare -A seen=()
  for row in "${rows[@]}"; do
    IFS=$'\t' read -r name status conclusion <<<"${row}"
    [[ "${name}" == "${ignore_prefix}"* ]] && continue
    seen["${name}"]=1
    if [[ "${status}" != "completed" ]]; then
      pending=1
      continue
    fi
    case "${conclusion}" in
      success|skipped|neutral) ;;
      *) failed=1 ;;
    esac
  done

  missing=0
  while IFS= read -r name; do
    if [[ -z "${seen[${name}]+x}" ]]; then
      missing=1
    fi
  done < <(jq -r '.[]' <<<"${required_json}")

  if (( failed )); then
    echo "a check failed on ${sha}" >&2
    exit 1
  fi

  if (( pending == 0 && missing == 0 )); then
    stable=$((stable + 1))
    if (( stable >= 2 )); then
      exit 0
    fi
    sleep 20
    continue
  fi

  stable=0
  sleep 20
done
