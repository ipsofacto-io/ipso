---
edr: 1
id: 01M9STC8KCHJP5Y0HKRDA4CXB2
slug: checkout-timeouts
title: "Checkout calls time out in 5 seconds"
status: accepted
owner: team:platform
scope:
  - org: example
    repo: "example/shop"
    paths: ["services/checkout/**"]
valid_from: 2026-01-01
valid_to: null
review_by: 2027-01-01
supersedes: []
criticality: warning
checks:
  - engine: opa
    target: agent-edit
    ref: policy/checkout-timeouts.rego
waivers: []
sources:
  - type: spec
    url: https://example.com/checkout
tags: [sample]
---

# Checkout calls time out in 5 seconds

## Context

A partner that answers slowly keeps customers waiting at the checkout.

## Decision

Checkout code doesn't wait longer than 5 seconds for another service.

## Alternatives considered

- No limit: one slow partner stops every order.

## Consequences

A longer timeout needs a person to look at it.

## Verification

`ipso hook` warns when an edit under services/checkout/ sets a 30 second timeout.
