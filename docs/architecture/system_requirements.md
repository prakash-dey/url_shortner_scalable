# System Requirements and Capacity Targets

## Product target

The URL shortener is designed for 10 million daily active users.

Because daily active users do not directly define infrastructure capacity, the system will be designed and tested against explicit request-rate targets.

## Initial traffic assumptions

- Daily active users: 10,000,000
- Assumed redirects per active user per day: 10
- Estimated redirects per day: 100,000,000
- Approximate average redirect rate: 1,158 requests per second
- Expected peak redirect rate: 5,000 requests per second
- Burst redirect target: 10,000 requests per second
- Read-to-write ratio: approximately 100:1

These assumptions must be updated when real production traffic becomes available.

## Performance targets

### Redirect service

- p95 latency: less than 50 milliseconds
- p99 latency: less than 100 milliseconds
- Cache hit ratio: greater than 95%
- Error rate under expected load: less than 0.1%
- Initial availability target: 99.9%

### Link management service

- Short-link creation latency: less than 200 milliseconds
- Link updates must become visible to the redirect system within 5 seconds
- Short-code and custom-alias uniqueness must be guaranteed

### Analytics

- Click processing must never block a redirect
- Click analytics must appear within 1 minute
- Event consumers must tolerate duplicate events
- Failed events must be recoverable

## Scalability requirements

- Services must be stateless where possible
- Every public service must support horizontal scaling
- Services must be independently deployable
- Each service must own its data
- Service failures must not unnecessarily cascade
- Redirect traffic must not depend on the analytics service
- Cached redirects should continue during temporary management-service failures

## Local testing limitations

The local environment will validate:

- Service communication
- Cache behavior
- Event processing
- Failure isolation
- Horizontal service instances
- Load-test scripts
- Latency and throughput trends

The local environment cannot certify support for 10 million users. Final capacity certification requires a production-like environment with separate load generators.

## Open capacity questions

- Final analytics event-retention period
- Expected number of newly created links per day
- Expected percentage of anonymous users
- Expected geographic traffic distribution
- Required recovery-point objective
- Required recovery-time objective