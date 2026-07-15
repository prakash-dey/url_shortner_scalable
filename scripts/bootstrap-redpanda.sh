#!/bin/sh

set -eu

BROKERS="${REDPANDA_BROKERS:-localhost:9092}"

rpk cluster config set auto_create_topics_enabled false -X "brokers=${BROKERS}"

create_topic() {
  topic="$1"
  partitions="$2"
  retention_ms="$3"

  rpk topic create "$topic" \
    --if-not-exists \
    --partitions "$partitions" \
    --replicas 1 \
    --topic-config cleanup.policy=delete \
    --topic-config "retention.ms=${retention_ms}" \
    -X "brokers=${BROKERS}"
}

create_topic links.lifecycle.v1 6 2592000000
create_topic links.lifecycle.retry.v1 3 604800000
create_topic links.lifecycle.dlq.v1 3 2592000000
create_topic clicks.received.v1 12 604800000
create_topic clicks.received.retry.v1 3 604800000
create_topic clicks.received.dlq.v1 3 2592000000

rpk topic list -X "brokers=${BROKERS}"
