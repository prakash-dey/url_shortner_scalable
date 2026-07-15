# URL Shortener Platform

Production infrastructure, architecture documentation, observability configuration and load tests for the URL shortener platform.

## Design target

- 10 million daily active users
- 5,000 peak redirect requests per second
- 10,000 redirect requests per second burst
- Redirect p99 below 100 milliseconds
- More than 95% cache hits
- Independently deployable microservices

## Documentation

- [System requirements](docs/architecture/system_requirements.md)
- [Production blueprint](docs/architecture/production-blueprint.md)
- [Repository strategy](docs/architecture/repository-strategy.md)
- [Microservices decision](docs/decisions/ADR-001-microservices-architecture.md)
- [Infrastructure decision](docs/decisions/ADR-002-infrastructure-stack.md)
- [Monorepo decision](docs/decisions/ADR-003-monorepo-strategy.md)

## Repository purpose

This repository owns:

- Independently deployable microservices under `services/`
- Local Docker Compose infrastructure
- Production deployment configuration
- Observability configuration
- Load tests
- Architecture documentation
- Operational runbooks

Microservices live in this monorepo while retaining independent build, test, database and deployment boundaries.

## Local startup

Start the lightweight core needed while coding:

```sh
docker compose up -d --wait
docker compose exec redpanda /bin/sh /etc/redpanda/bootstrap-topics.sh
```

Start analytics and observability when needed:

```sh
docker compose --profile analytics --profile observability up -d --wait
```

Local UIs: Redpanda `http://localhost:8080`, Traefik `http://localhost:8090`, and Grafana `http://localhost:3000`.
