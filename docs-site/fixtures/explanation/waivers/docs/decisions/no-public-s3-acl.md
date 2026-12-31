---
edr: 1
id: 01MACW3J910JTEPHZK542WJKKK
slug: no-public-s3-acl
title: "S3 buckets have no public ACL"
status: accepted
owner: team:security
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
    ref: ipso:aws/s3-no-public-acl
    mode: block
waivers:
  - reason: "The partner opens public links until it moves to signed ones"
    approver: Sarah
    valid_from: 2026-06-01
    valid_to: 2026-07-01
sources:
  - type: spec
    url: https://example.com/buckets
tags: [sample]
---

# S3 buckets have no public ACL

## Context

A public bucket shows its files to anyone on the internet.

## Decision

No S3 bucket in a Terraform plan has a public ACL.

## Alternatives considered

- Review buckets by hand: a reviewer misses one sooner or later.

## Consequences

A plan with a public bucket fails, unless a waiver is in force.

## Verification

`ipso check plan` on every pull request.
