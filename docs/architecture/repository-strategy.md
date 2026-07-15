# Repository Strategy

## Approach

The platform uses a monorepo containing infrastructure, documentation, load tests, shared contracts and independently deployable microservices.

Microservices remain operationally independent. Each service has its own package manifest, environment contract, tests, Dockerfile, database migrations and deployment pipeline. CI uses path filters so a service change builds and deploys only the affected service and its dependants.

## Layout

```text
urlshortner/
├── compose.yaml
├── docs/
├── infrastructure/
├── load-tests/
├── scripts/
└── services/
    ├── gateway/
    ├── identity-service/
    ├── link-service/
    ├── redirect-service/
    ├── redirect-projector/
    ├── analytics-worker/
    ├── analytics-api/
    └── web/
```

## Boundaries

- A service may import only explicitly published shared contracts, never another service's internal source.
- Each service owns its database and migrations.
- Services communicate through versioned HTTP APIs or Redpanda events.
- A service must be buildable, testable and deployable from its own directory.
- Infrastructure configuration stays at the repository root.

## Why a monorepo

- Atomic changes across API and event contracts.
- One local development environment.
- Centralized security, CI and dependency policies.
- Easier discovery while the team and platform are growing.

Repository size is controlled with service boundaries, path-filtered CI and selective Docker build contexts.
