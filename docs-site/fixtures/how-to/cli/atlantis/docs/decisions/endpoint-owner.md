---
edr: 1
id: 01M6D2A7QXMS2J6R8C4YD7F9NE
slug: endpoint-owner
title: "Service endpoints name an owner"
status: accepted
owner: team:platform
scope:
  - org: example
    repo: "example/shop"
valid_from: 2026-01-01
valid_to: null
review_by: 2027-01-01
supersedes: []
criticality: warning
checks:
  - engine: opa
    target: terraform-plan
    ref: policies/endpoint-owner.rego
waivers: []
sources:
  - type: spec
    url: https://example.com/endpoint-owner
tags: [sample]
---

# Service endpoints name an owner

## Context

An endpoint with no owner has nobody to ask when it breaks.

## Decision

Every service endpoint names an owning team.

## Alternatives considered

- Block on a missing owner: it is cheaper to fix later.

## Consequences

A missing owner prints a warning, and the plan can still be applied.

## Verification

`ipso check plan` on every plan.
