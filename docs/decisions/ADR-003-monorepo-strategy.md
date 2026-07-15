# ADR-003: Monorepo Strategy

## Status

Accepted

## Decision

All platform services, infrastructure, documentation and load tests will live in one Git repository. Services remain independently deployable and retain strict source-code, data-ownership and runtime boundaries.

## Consequences

- Cross-service contract changes can be reviewed and committed atomically.
- Local development and platform configuration have one source of truth.
- CI must use path filters and service-specific build contexts.
- Services must not import another service's internal implementation.
- Repository conventions and dependency policies apply consistently to every service.
