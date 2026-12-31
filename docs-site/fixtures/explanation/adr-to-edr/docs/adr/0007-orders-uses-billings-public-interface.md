# 7. Orders uses Billing's public interface

Date: 2025-10-14

## Status

Accepted

## Context

Orders calls Billing's ledger directly, so Billing can't move it without breaking Orders.

## Decision

Orders uses Billing's public interface, so Billing can reorganize its ledger without breaking Orders.

## Consequences

Billing keeps its public interface stable.
