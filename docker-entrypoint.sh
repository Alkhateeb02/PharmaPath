#!/bin/sh
set -e

# Wait for database to be ready
echo "Waiting for database to be ready..."
until pg_isready -h db -p 5432 -U postgres; do
  sleep 1
done
echo "Database is ready!"

# Initialize database if needed
echo "Initializing database..."
psql -h db -U postgres -d Ppath-test -f /docker-entrypoint-initdb.d/schema.sql 2>/dev/null || echo "Database may already be initialized"

# Start the application
exec "$@"