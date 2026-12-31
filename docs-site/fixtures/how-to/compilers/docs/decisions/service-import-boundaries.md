---
edr: 1
id: 01M9TVA5XDJ0W6A7DYV2B0VCMS
slug: service-import-boundaries
title: "Services keep to each other's public entry point"
status: accepted
owner: team:payments
scope:
  - org: example
    repo: "example/shop"
valid_from: 2026-01-01
valid_to: null
review_by: 2027-01-01
supersedes: []
criticality: blocking
checks:
  - engine: depcruise
    ref: rules/depcruise.json
waivers: []
sources:
  - type: spec
    url: https://example.com/service-import-boundaries
tags: [sample]
---

# Services keep to each other's public entry point

## Context

Orders stops building when Billing moves an internal file.

## Decision

A service imports another service through its index file, never from its internal folder.

## Alternatives considered

- A note in the README: an editor suggests the internal file anyway.

## Consequences

A cross-service import from internal/ fails.

## Verification

`ipso check depcruise services` on every pull request.
