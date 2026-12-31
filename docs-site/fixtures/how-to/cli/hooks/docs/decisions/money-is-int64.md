---
edr: 1
id: 01M9STC8KCHJP5Y0HKRDA4CXB1
slug: money-is-int64
title: "Money fields use int64"
status: accepted
owner: team:payments
scope:
  - org: example
    repo: "example/shop"
    paths: ["services/**"]
valid_from: 2026-01-01
valid_to: null
review_by: 2027-01-01
supersedes: []
criticality: warning
checks:
  - engine: opa
    target: agent-edit
    ref: policy/no-float.rego
waivers: []
sources:
  - type: spec
    url: https://example.com/money-is-int64
tags: [sample]
---

# Money fields use int64

## Context

A float64 loses cents.

## Decision

Money fields use int64, not float64.

## Alternatives considered

- float64: rounding errors.

## Consequences

An edit under services/ that adds a float64 gets a second look.

## Verification

`ipso hook` on every edit under services/.
