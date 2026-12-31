---
edr: 1
id: 01M6D2A7QXGZ4H8K3N9PV5T6WB
slug: private-endpoints
title: "Service endpoints stay private"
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
  - engine: opa
    target: terraform-plan
    ref: policies/private-endpoints.rego
waivers: []
sources:
  - type: spec
    url: https://example.com/private-endpoints
tags: [sample]
---

# Service endpoints stay private

## Context

Anyone can reach a public endpoint, and one attribute is enough to open it.

## Decision

No service endpoint in this repository is public.

## Alternatives considered

- Review every endpoint by hand: a check runs on every change and does not get tired.

## Consequences

A plan that opens an endpoint cannot be applied.

## Verification

`ipso check plan` on every plan.
