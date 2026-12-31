---
edr: 1
id: 01M9TVA5XK7XYZHC02BYH9JRHP
slug: postgres-only
title: "New relational datastores use PostgreSQL"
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
    ref: ipso:terraform/postgres-only
waivers: []
sources:
  - type: spec
    url: https://example.com/postgres-only
tags: [sample]
---

# New relational datastores use PostgreSQL

## Context

Every extra database engine adds backups, upgrades and on-call work.

## Decision

All new managed databases use PostgreSQL.

## Alternatives considered

- Let every service pick its own engine: the operational work grows faster than the team.

## Consequences

A plan with another engine fails.

## Verification

`ipso check plan` on every pull request.
