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

- [System requirements](docs/architecture/system-requirements.md)
- [Production blueprint](docs/architecture/production-blueprint.md)
- [Repository strategy](docs/architecture/repository-strategy.md)
- [Microservices decision](docs/decisions/ADR-001-microservices-architecture.md)
- [Infrastructure decision](docs/decisions/ADR-002-infrastructure-stack.md)

## Repository purpose

This repository owns:

- Local Docker Compose infrastructure
- Production deployment configuration
- Observability configuration
- Load tests
- Architecture documentation
- Operational runbooks

Individual microservices live in separate repositories.