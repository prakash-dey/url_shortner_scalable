#!/bin/bash

set -euo pipefail

psql \
  --username "$POSTGRES_USER" \
  --dbname postgres \
  --set=ON_ERROR_STOP=1 \
  --set=identity_password="$IDENTITY_DB_PASSWORD" \
  --set=link_password="$LINK_DB_PASSWORD" \
  --set=redirect_projector_password="$REDIRECT_PROJECTOR_DB_PASSWORD" \
  --set=redirect_service_password="$REDIRECT_SERVICE_DB_PASSWORD" <<'SQL'

CREATE ROLE identity_user
    LOGIN
    PASSWORD :'identity_password';

CREATE ROLE link_user
    LOGIN
    PASSWORD :'link_password';

CREATE ROLE redirect_projector_user
    LOGIN
    PASSWORD :'redirect_projector_password';

CREATE ROLE redirect_service_user
    LOGIN
    PASSWORD :'redirect_service_password';

CREATE DATABASE identity_db OWNER identity_user;
CREATE DATABASE link_db OWNER link_user;
CREATE DATABASE redirect_read_db OWNER redirect_projector_user;

REVOKE ALL ON DATABASE identity_db FROM PUBLIC;
REVOKE ALL ON DATABASE link_db FROM PUBLIC;
REVOKE ALL ON DATABASE redirect_read_db FROM PUBLIC;

GRANT CONNECT ON DATABASE identity_db TO identity_user;
GRANT CONNECT ON DATABASE link_db TO link_user;
GRANT CONNECT ON DATABASE redirect_read_db TO redirect_projector_user;
GRANT CONNECT ON DATABASE redirect_read_db TO redirect_service_user;

\connect identity_db

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO identity_user;

\connect link_db

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO link_user;

\connect redirect_read_db

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO redirect_projector_user;
GRANT USAGE ON SCHEMA public TO redirect_service_user;

ALTER DEFAULT PRIVILEGES
    FOR ROLE redirect_projector_user
    IN SCHEMA public
    GRANT SELECT ON TABLES TO redirect_service_user;

SQL