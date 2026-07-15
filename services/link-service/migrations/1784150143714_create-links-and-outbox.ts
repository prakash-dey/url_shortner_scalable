import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    CREATE TABLE links (
      id UUID PRIMARY KEY DEFAULT uuidv7(),
      owner_id UUID,
      short_code VARCHAR(20) NOT NULL,
      destination_url TEXT NOT NULL,
      redirect_type SMALLINT NOT NULL DEFAULT 302,
      status VARCHAR(16) NOT NULL DEFAULT 'active',
      is_custom_alias BOOLEAN NOT NULL DEFAULT FALSE,
      expires_at TIMESTAMPTZ,
      version BIGINT NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      disabled_at TIMESTAMPTZ,
      deleted_at TIMESTAMPTZ,

      CONSTRAINT links_short_code_unique UNIQUE (short_code),
      CONSTRAINT links_short_code_length_check
        CHECK (CHAR_LENGTH(short_code) BETWEEN 3 AND 20),
      CONSTRAINT links_short_code_format_check
        CHECK (short_code ~ '^[0-9A-Za-z-]+$'),
      CONSTRAINT links_destination_url_length_check
        CHECK (CHAR_LENGTH(destination_url) BETWEEN 1 AND 4096),
      CONSTRAINT links_redirect_type_check
        CHECK (redirect_type IN (301, 302)),
      CONSTRAINT links_status_check
        CHECK (status IN ('active', 'disabled', 'deleted')),
      CONSTRAINT links_version_positive_check
        CHECK (version > 0),
      CONSTRAINT links_expiration_check
        CHECK (expires_at IS NULL OR expires_at > created_at),
      CONSTRAINT links_disabled_state_check
        CHECK ((status = 'disabled') = (disabled_at IS NOT NULL)),
      CONSTRAINT links_deleted_state_check
        CHECK ((status = 'deleted') = (deleted_at IS NOT NULL))
    );

    CREATE INDEX links_owner_created_idx
      ON links (owner_id, created_at DESC, id DESC)
      WHERE owner_id IS NOT NULL AND deleted_at IS NULL;

    CREATE INDEX links_active_expiration_idx
      ON links (expires_at, id)
      WHERE status = 'active' AND expires_at IS NOT NULL;

    CREATE TABLE outbox_events (
      id UUID PRIMARY KEY DEFAULT uuidv7(),
      aggregate_type VARCHAR(32) NOT NULL DEFAULT 'link',
      aggregate_id UUID NOT NULL,
      event_type VARCHAR(64) NOT NULL,
      event_version SMALLINT NOT NULL DEFAULT 1,
      aggregate_version BIGINT NOT NULL,
      payload JSONB NOT NULL,
      occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      published_at TIMESTAMPTZ,
      attempts INTEGER NOT NULL DEFAULT 0,
      next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_error TEXT,

      CONSTRAINT outbox_aggregate_version_unique
        UNIQUE (aggregate_id, aggregate_version),
      CONSTRAINT outbox_aggregate_type_check
        CHECK (aggregate_type = 'link'),
      CONSTRAINT outbox_event_version_positive_check
        CHECK (event_version > 0),
      CONSTRAINT outbox_aggregate_version_positive_check
        CHECK (aggregate_version > 0),
      CONSTRAINT outbox_attempts_nonnegative_check
        CHECK (attempts >= 0),
      CONSTRAINT outbox_payload_object_check
        CHECK (JSONB_TYPEOF(payload) = 'object')
    );

    CREATE INDEX outbox_events_pending_idx
      ON outbox_events (next_attempt_at, occurred_at, id)
      WHERE published_at IS NULL;

    CREATE INDEX outbox_events_published_idx
      ON outbox_events (published_at)
      WHERE published_at IS NOT NULL;
  `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    DROP TABLE IF EXISTS outbox_events;
    DROP TABLE IF EXISTS links;
  `);
}
