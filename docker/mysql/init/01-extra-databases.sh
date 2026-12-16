#!/bin/bash
# Runs once, when the MySQL data volume is first created.
#
# The app user only gets privileges on MYSQL_DATABASE by default. Two more databases
# are needed, and the app user gets access to exactly those, not to the whole server:
#   - <db>_shadow: used by `prisma migrate dev` to detect schema drift.
#   - <db>_test:   used by the backend e2e tests, so they never touch dev data.
set -euo pipefail

mysql -u root -p"${MYSQL_ROOT_PASSWORD}" <<-EOSQL
  CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}_shadow\`;
  CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}_test\`;
  GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}_shadow\`.* TO '${MYSQL_USER}'@'%';
  GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}_test\`.* TO '${MYSQL_USER}'@'%';
EOSQL
