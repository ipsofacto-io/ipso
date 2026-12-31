---
edr: 1
id: 01MACW3J99JWF5B5TSSPKYY15X
slug: unit-tests-ran
title: "The unit tests ran and passed"
status: accepted
owner: team:platform
scope:
  - org: example
    repo: "example/shop"
valid_from: 2026-01-01
valid_to: null
review_by: 2027-01-01
supersedes: []
criticality: blocking
checks:
  - engine: ci-binding
    job: unit
waivers: []
sources:
  - type: spec
    url: https://example.com/unit-tests-ran
tags: [sample]
---

# The unit tests ran and passed

## Context

A job that never started looks the same as one with nothing to report.

## Decision

No change is merged unless the unit job finished with success for that commit.

## Alternatives considered

- Trust the green tick: it says nothing about a job that is missing.

## Consequences

A skipped or renamed job stops the merge until somebody looks.

## Verification

`ipso check ci` reads the job evidence of the commit.
