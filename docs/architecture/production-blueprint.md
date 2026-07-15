# URL Shortener Production Blueprint

## 1. Purpose

This document defines the production architecture, service boundaries, data ownership, communication contracts, reliability expectations, security requirements, testing strategy and implementation sequence for the URL shortener platform.

The platform is designed for 10 million daily active users.

## 2. Capacity assumptions

- Daily active users: 10,000,000
- Assumed redirects per user per day: 10
- Estimated redirects per day: 100,000,000
- Average redirect traffic: approximately 1,158 RPS
- Expected peak traffic: 5,000 RPS
- Burst target: 10,000 RPS
- Approximate redirect-to-link-creation ratio: 100:1

These assumptions must be replaced with measured production data when available.

## 3. Service-level objectives

### Redirect service

- Availability: 99.9% initially
- p95 latency: less than 50 milliseconds
- p99 latency: less than 100 milliseconds
- Error rate: less than 0.1%
- Redis cache-hit ratio: greater than 95%

### Link service

- Link-creation latency: less than 200 milliseconds
- Link changes visible to redirects within 5 seconds
- Administrative disabling visible within 1 second
- Short-code uniqueness guaranteed

### Analytics

- Analytics processing must not block redirects
- Analytics visible within 1 minute
- Duplicate events must not corrupt results
- Queue backlog must recover after consumer downtime

## 4. System architecture

External traffic enters through a CDN, WAF and load balancer.

API traffic is routed through the API Gateway.

Redirect traffic is routed directly to the Redirect Service to avoid unnecessary gateway processing.

The Link Service owns authoritative link data.

The Redirect Service uses Redis and a dedicated read model.

Link changes are propagated through Kafka-compatible events.

Click events are processed asynchronously and stored in ClickHouse.

## 5. Service catalogue

### 5.1 API Gateway

Responsibilities:

- Route public API requests
- Verify authentication tokens
- Apply distributed rate limits
- Add request and trace identifiers
- Enforce request-size limits
- Apply security headers
- Produce structured access logs

The gateway does not contain domain business logic and does not own a business database.

### 5.2 Identity Service

Responsibilities:

- User registration
- Login and logout
- Password hashing
- Session management
- Refresh-token rotation
- Password reset
- Email verification
- User roles

Owns:

- Users
- Password credentials
- Sessions
- Refresh tokens
- Password-reset tokens
- Email-verification tokens

### 5.3 Link Management Service

Responsibilities:

- Generate short codes
- Create links
- Reserve custom aliases
- List user links
- Edit destinations
- Set expiration dates
- Delete or disable links
- Enforce ownership
- Perform administrative link controls
- Publish link lifecycle events

Owns:

- Link records
- Short-code uniqueness
- Custom aliases
- Link ownership
- Link status
- Link expiration
- Transactional outbox records

### 5.4 Redirect Service

Responsibilities:

- Resolve short codes
- Read mappings from Redis
- Fall back to the redirect read model
- Validate link status and expiration
- Return HTTP redirects
- Publish click events asynchronously
- Expose redirect metrics

The redirect path must not depend on:

- Identity Service
- Analytics Service
- Web application
- ClickHouse

### 5.5 Redirect Projection Worker

Responsibilities:

- Consume link lifecycle events
- Maintain the redirect read model
- Populate and invalidate Redis
- Process events idempotently
- Retry failed processing
- Route unrecoverable events to a dead-letter topic

### 5.6 Analytics Worker

Responsibilities:

- Consume click events
- Validate event schemas
- Enrich country, browser and device information
- Classify basic bot traffic
- Store raw events in ClickHouse
- Build hourly and daily aggregates
- Retry failed processing

### 5.7 Analytics Query Service

Responsibilities:

- Return total click counts
- Return daily and hourly time-series data
- Return country, referrer and device summaries
- Enforce link ownership
- Limit query range and result size
- Protect ClickHouse from expensive queries

### 5.8 Web Application

Responsibilities:

- Marketing website
- Signup and login interface
- User dashboard
- Link creation and management
- Analytics charts
- Administrator interface

The web application communicates only through public APIs.

## 6. Repository ownership

The `urlshortner` monorepo contains platform infrastructure and independently deployable services under `services/`:

- `services/gateway`: API Gateway
- `services/identity-service`: Identity Service
- `services/link-service`: Link Management Service
- `services/redirect-service`: Redirect Service
- `services/redirect-projector`: Redirect Projection Worker
- `services/analytics-worker`: Analytics Worker
- `services/analytics-api`: Analytics Query Service
- `services/web`: Next.js application

Every deployable service directory must contain:

- README
- Dockerfile
- Environment-variable example
- Health endpoint
- Readiness endpoint
- Metrics endpoint
- Unit tests
- Integration tests
- CI configuration or a root workflow scoped to its path
- API or event contracts
- Database migrations when applicable

## 7. Data ownership

### Identity PostgreSQL database

Contains:

- users
- credentials
- sessions
- refresh_tokens
- password_reset_tokens
- email_verification_tokens

Only the Identity Service may access this database.

### Link PostgreSQL database

Contains:

- links
- custom alias and short-code uniqueness
- link ownership
- link status
- transactional outbox

Only the Link Service may access this database.

### Redirect read PostgreSQL database

Contains a read-optimized projection:

- short_code
- destination_url
- redirect_type
- status
- expires_at
- version
- updated_at

Only the Redirect Service and Redirect Projection Worker may access this database.

### Redirect Redis

Contains:

- Positive mapping cache
- Negative mapping cache
- Emergency disabled-link deny list

### Rate-limit Redis

Contains:

- Anonymous IP counters
- Authenticated-user counters
- Gateway distributed counters

Redirect caching and rate limiting use separate Redis deployments.

### ClickHouse

Contains:

- Raw click events
- Hourly aggregates
- Daily aggregates
- Country summaries
- Referrer summaries
- Device summaries

## 8. Short-code strategy

Generated short codes use cryptographically secure random Base62 values.

Initial generated length:

- 8 characters

Rules:

- Database uniqueness constraint is mandatory
- Generation retries after a collision
- Generated codes are case-sensitive
- Custom aliases are 3–20 characters
- Custom aliases allow lowercase letters, numbers and hyphens
- Custom aliases are normalized to lowercase
- Reserved system paths cannot be used as aliases

Reserved paths include:

- api
- admin
- login
- signup
- health
- metrics
- internal

Internal database IDs and public short codes are separate values.

## 9. Redirect behavior

Editable links use HTTP 302 or 307 redirects.

HTTP 301 is allowed only when a link is explicitly immutable.

Redirect resolution order:

1. Validate short-code format
2. Check emergency deny list
3. Read Redis mapping
4. On cache miss, read redirect read database
5. Populate Redis
6. Check active status
7. Check expiration
8. Return redirect
9. Queue click event asynchronously

Unknown codes use short-lived negative caching.

Analytics publication must use a bounded asynchronous mechanism. Queue failure must not indefinitely hold the redirect response.

## 10. Link consistency

The Link Service is the authoritative write model.

Link changes are stored together with an outbox event in one PostgreSQL transaction.

An outbox publisher sends committed events to the event platform.

The Redirect Projection Worker updates the redirect read model and cache.

New and updated links should become visible within 5 seconds.

Administrative disabling must use a priority invalidation path and become visible within 1 second.

Consumers compare link versions so an older event cannot overwrite a newer state.

## 11. Public API boundaries

### Identity

- `POST /v1/auth/signup`
- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `POST /v1/auth/logout`
- `POST /v1/auth/forgot-password`
- `POST /v1/auth/reset-password`
- `POST /v1/auth/verify-email`

### Links

- `POST /v1/links`
- `GET /v1/links`
- `GET /v1/links/{linkId}`
- `PATCH /v1/links/{linkId}`
- `DELETE /v1/links/{linkId}`
- `POST /v1/links/{linkId}/disable`
- `POST /v1/links/{linkId}/enable`

### Analytics

- `GET /v1/links/{linkId}/analytics`
- `GET /v1/links/{linkId}/analytics/timeseries`
- `GET /v1/links/{linkId}/analytics/countries`
- `GET /v1/links/{linkId}/analytics/referrers`
- `GET /v1/links/{linkId}/analytics/devices`

### Redirect

- `GET /{shortCode}`

API details must be defined through OpenAPI specifications owned by the producing service.

Cursor pagination must be used for link lists.

## 12. Event contracts

Every event envelope contains:

- `eventId`
- `eventType`
- `eventVersion`
- `occurredAt`
- `traceId`
- `producer`
- `payload`

### Link topics

Topic:

- `links.lifecycle.v1`

Events:

- `LinkCreated`
- `LinkDestinationChanged`
- `LinkExpirationChanged`
- `LinkDisabled`
- `LinkEnabled`
- `LinkDeleted`

Partition key:

- Link ID

This preserves ordering for changes to one link.

### Click topic

Topic:

- `clicks.received.v1`

Event:

- `ClickReceived`

Click partitioning must distribute traffic across partitions and avoid placing all clicks for one popular link on one partition.

### Failure topics

- `links.lifecycle.retry.v1`
- `links.lifecycle.dlq.v1`
- `clicks.received.retry.v1`
- `clicks.received.dlq.v1`

Consumers must be idempotent.

Contract changes must remain backward-compatible within a version.

## 13. Authentication and authorization

Use short-lived access tokens and rotating refresh tokens.

Refresh tokens must be:

- Stored securely
- Hashed in the database
- Rotated after use
- Revocable
- Associated with a session

Passwords must use Argon2id.

Authorization is enforced by the service owning the resource.

The gateway may authenticate the caller, but the Link and Analytics services must still enforce ownership and roles.

## 14. Security requirements

- HTTPS everywhere in production
- Only HTTP and HTTPS destination schemes allowed
- Reject URLs containing embedded credentials
- Reject localhost destinations
- Reject private, loopback and link-local IP ranges
- Protect against DNS rebinding
- Apply malware and blocklist checks
- Validate all API input
- Apply output encoding
- Protect cookie-based endpoints against CSRF
- Prevent IDOR and broken access control
- Never log passwords, tokens or secrets
- Keep secrets outside Git
- Apply request-size and timeout limits
- Scan dependencies and container images
- Run containers as non-root
- Use least-privilege database accounts

Full client IP addresses should not be retained for analytics unless required. Prefer country-level enrichment followed by truncation, hashing or deletion.

## 15. Reliability requirements

Every service provides:

- `/health`: process health
- `/ready`: dependency readiness
- `/metrics`: Prometheus metrics

Every network call must define:

- Connection timeout
- Request timeout
- Limited retries
- Backoff with jitter
- Circuit-breaking behavior where appropriate

Retries are allowed only for safe or idempotent operations.

Every event consumer must handle:

- Duplicate delivery
- Delayed delivery
- Out-of-order delivery
- Poison messages
- Consumer restart
- Queue backlog

Graceful shutdown must stop accepting new work and finish or safely return in-progress work.

## 16. Observability

All services emit structured JSON logs containing:

- Timestamp
- Log level
- Service name
- Environment
- Request ID
- Trace ID
- Event ID when applicable
- Safe error details

Metrics include:

- Request rate
- Error rate
- Latency percentiles
- Active requests
- Redis hit and miss rate
- Database query latency
- Connection-pool usage
- Kafka producer errors
- Consumer lag
- Event-processing rate
- Dead-letter count

OpenTelemetry propagates trace context through HTTP and events.

Prometheus stores metrics.

Grafana displays dashboards.

Loki stores logs.

Tempo stores traces.

## 17. Local infrastructure

Docker Compose profiles:

### Core

- Traefik
- PostgreSQL
- PgBouncer
- Redirect Redis
- Rate-limit Redis
- Redpanda
- Schema Registry

### Analytics

- ClickHouse
- Analytics Worker
- Analytics Query Service

### Observability

- Prometheus
- Grafana
- Loki
- Tempo
- OpenTelemetry Collector

Local PostgreSQL may use one container but must provide separate databases and users.

## 18. Production deployment

Services must be independently deployable.

Production deployment must support:

- Multiple redirect instances
- Horizontal autoscaling
- Rolling deployments
- Readiness-based traffic routing
- Resource requests and limits
- Pod disruption controls
- Multi-zone distribution
- Managed PostgreSQL backups
- Redis replication or clustering
- Kafka replication
- ClickHouse replication appropriate to retention requirements
- Secret-manager integration

The redirect service must have enough spare capacity to tolerate the loss of one instance or one availability zone.

## 19. Testing strategy

### Unit tests

Cover:

- Validation
- Short-code generation
- Authorization rules
- Expiration rules
- Event transformation
- Retry decisions

### Integration tests

Cover:

- PostgreSQL migrations
- Redis behavior
- Outbox publication
- Event consumption
- ClickHouse writes
- API contracts

### Contract tests

Verify:

- OpenAPI compatibility
- Event-schema compatibility
- Consumer expectations

### End-to-end tests

Cover:

- Signup and login
- Link creation
- Redirect
- Link update
- Link expiration
- Link disabling
- Analytics visibility

### Load tests

Test progressively:

- 100 RPS
- 500 RPS
- 1,000 RPS
- 2,000 RPS
- 5,000 RPS
- 10,000 RPS burst

Scenarios:

- Warm cache
- Cold cache
- 99:1 read/write workload
- Popular-link hotspot
- Invalid-code traffic
- Redis degradation
- Kafka slowdown
- Analytics-worker shutdown
- Redirect-instance termination

## 20. Delivery sequence

### Stage 0: Platform foundation

- Local infrastructure
- Service template
- Contract conventions
- Observability
- CI standards

### Stage 1: Critical redirect path

- Link Service
- Link PostgreSQL
- Transactional outbox
- Link lifecycle events
- Redirect Projection Worker
- Redirect read model
- Redis cache
- Redirect Service
- Initial load tests

### Stage 2: Failure isolation

- Instance termination tests
- Kafka outage tests
- Redis degradation tests
- Duplicate-event tests
- Database recovery tests

### Stage 3: Identity

- Identity Service
- Gateway authentication
- Sessions
- Authorization
- Password reset

### Stage 4: Dashboard

- Next.js application
- Link creation
- Link listing
- Editing
- Expiration
- Disabling

### Stage 5: Analytics

- Click events
- Analytics Worker
- ClickHouse
- Analytics API
- Dashboard charts

### Stage 6: Abuse prevention

- Distributed rate limits
- SSRF protection
- Malware screening
- Administrator controls
- Audit records

### Stage 7: Production validation

- Capacity testing
- Backup and restore
- Deployment rollback
- Security testing
- Alert verification
- Operational runbooks

## 21. Definition of done

A service is not complete until it has:

- Documented API or event contracts
- Input validation
- Authentication and authorization where required
- Unit tests
- Integration tests
- Health and readiness endpoints
- Prometheus metrics
- Structured logs
- Trace propagation
- Docker image
- CI checks
- Database migrations where applicable
- Resource limits
- Graceful shutdown
- Timeout and retry behavior
- Security review
- Load testing where applicable
- Updated operational documentation

## 22. Remaining product decisions

These decisions require product-owner input:

- Custom domains in version one or later
- Analytics retention period
- GDPR deletion requirements
- OAuth providers
- Production cloud provider
- Required recovery-point objective
- Required recovery-time objective
- Whether anonymous links expire automatically
- Whether immutable 301 links are offered
