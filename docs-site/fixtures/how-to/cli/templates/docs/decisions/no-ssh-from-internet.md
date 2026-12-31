---
edr: 1
id: 01MB1H6T2ZC9QW4N8XK5R7D3VE
slug: no-ssh-from-internet
title: "SSH is not open to the internet"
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
    ref: ipso:aws/sg-no-ssh-from-internet
waivers: []
sources:
  - type: spec
    url: https://example.com/no-ssh-from-internet
tags: [sample]
---

# SSH is not open to the internet

## Context

Anyone on the internet can try to log in through an open SSH port.

## Decision

No security group allows SSH from the internet.

## Alternatives considered

- A Rego file of our own: it repeats a rule that ipso already has.

## Consequences

A plan that opens port 22 to everyone fails.

## Verification

`ipso check plan` on every pull request.
