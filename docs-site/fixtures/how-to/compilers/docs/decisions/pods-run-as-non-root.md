---
edr: 1
id: 01M6D9H4Y4T43V8X3Z91E6GNPQ
slug: pods-run-as-non-root
title: "Pods run as non-root"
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
  - engine: kyverno
    ref: policies/run-as-non-root.yaml
waivers: []
sources:
  - type: spec
    url: https://example.com/pods-run-as-non-root
tags: [sample]
---

# Pods run as non-root

## Context

A container that runs as root makes a break-in much worse.

## Decision

Every pod sets `runAsNonRoot: true`.

## Alternatives considered

- Enforce it only in the cluster: authors find out when they deploy.

## Consequences

A manifest with a root pod fails.

## Verification

`ipso check kyverno` on the rendered manifests.
