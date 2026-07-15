# ADR-001: Microservices Architecture

## Status

Accepted

## Context

The platform must be designed for 10 million daily active users. Redirect traffic is read-heavy and must remain fast and available even when management or analytics components experience failures.

The services require different scaling patterns:

- Redirect service: extremely high read traffic
- Link service: lower write traffic
- Identity service: security-sensitive operations
- Analytics: asynchronous, high-volume event processing

## Decision

The platform will use independently deployable microservices.

Each service will:

- Have one clearly defined responsibility
- Own its data
- Have its own build and deployment pipeline
- Expose versioned contracts
- Provide health, readiness and metrics endpoints
- Support independent horizontal scaling
- Avoid direct access to another service's database

## Initial services

### API Gateway

Responsibilities:

- Public API routing
- Authentication-token verification
- Rate limiting
- Request IDs
- Security headers
- Request and response logging

The gateway does not contain business logic.

### Identity Service

Responsibilities:

- User registration
- Login and logout
- Password hashing
- Session and refresh-token management
- Password reset
- User roles

Data ownership:

- Users
- Credentials
- Sessions
- Password-reset tokens

### Link Management Service

Responsibilities:

- Create short links
- Generate unique short codes
- Manage custom aliases
- Edit destinations
- Expire, disable and delete links
- Enforce link ownership

Data ownership:

- Links
- Short codes
- Custom aliases
- Link status
- Link ownership

### Redirect Service

Responsibilities:

- Resolve short codes
- Check status and expiration
- Return redirects
- Publish click events asynchronously

The redirect service must not call identity or analytics services during the redirect path.

### Redirect Projection Worker

Responsibilities:

- Consume link lifecycle events
- Maintain the redirect read model
- Update or invalidate Redis entries
- Process duplicate events safely

### Analytics Worker

Responsibilities:

- Consume click events
- Enrich click information
- Store analytics events
- Produce aggregate statistics
- Retry failed processing

### Analytics Query Service

Responsibilities:

- Return click totals
- Return time-series analytics
- Enforce analytics ownership
- Protect the analytics database from unbounded queries

### Web Application

The Next.js application is independently deployed and communicates with backend services through the API Gateway.

## Communication rules

Synchronous HTTP communication will be used when an immediate response is required.

Kafka-compatible events will be used for:

- Link-created events
- Link-updated events
- Link-disabled events
- Link-expired events
- Link-deleted events
- Click events
- User-deletion events

Every event must include:

- Event ID
- Event type
- Event version
- Creation timestamp
- Trace ID
- Payload

Consumers must be idempotent.

## Data ownership rules

- A service must not query another service's database
- Database migrations belong to the owning service
- Cross-service changes are propagated through APIs or events
- Shared database tables are prohibited
- Credentials must be different for every service database

## Consequences

### Benefits

- Independent scaling
- Independent deployment
- Failure isolation
- Clear ownership
- Technology choices can evolve per service

### Costs

- More repositories and deployments
- Distributed tracing is required
- Eventual consistency must be handled
- Contract versioning is required
- Local development is more complex
- Operational and infrastructure overhead is higher

## Enforcement

A new microservice will only be introduced when it owns a distinct business capability or requires independent scaling or failure isolation.