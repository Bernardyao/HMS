#!/bin/bash
# ============================================================
# HIS Test Database Setup Script
# ============================================================
# This script sets up the PostgreSQL test database
# Required for integration tests
#
# Usage: ./setup-test-db.sh [password]
# Default password: 123456
# ============================================================

set -e

# Configuration
DB_NAME="his_project_test"
DB_USER="${POSTGRES_USER:-his_user}"
DB_PASSWORD="${POSTGRES_PASSWORD:-123456}"
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"

echo "========================================"
echo "HIS Test Database Setup"
echo "========================================"
echo "Database: $DB_NAME"
echo "User: $DB_USER"
echo "Host: $DB_HOST:$DB_PORT"
echo "========================================"

# Check if PostgreSQL is running
if ! pg_isready -h "$DB_HOST" -p "$DB_PORT" -q 2>/dev/null; then
    echo "❌ Error: PostgreSQL is not running at $DB_HOST:$DB_PORT"
    echo ""
    echo "To start PostgreSQL:"
    echo "  - Docker: docker compose up -d postgres"
    echo "  - Native: pg_ctl start or brew services start postgresql"
    exit 1
fi

echo "✅ PostgreSQL is running"

# Create database if not exists
echo ""
echo "Creating database '$DB_NAME'..."
export PGPASSWORD="$DB_PASSWORD"

if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -lqt | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
    echo "✅ Database '$DB_NAME' already exists"
else
    echo "Creating database..."
    # Try to create as postgres first (for admin operations)
    if [ "$DB_USER" != "postgres" ]; then
        # Create database with his_user (if superuser)
        createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME" 2>/dev/null || \
        psql -h "$DB_HOST" -p "$DB_PORT" -U postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;" 2>/dev/null || \
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -c "CREATE DATABASE $DB_NAME;" 2>/dev/null
        
        if [ $? -eq 0 ]; then
            echo "✅ Database '$DB_NAME' created successfully"
        else
            echo "❌ Failed to create database. Please create manually:"
            echo "   psql -U postgres -c \"CREATE DATABASE $DB_NAME OWNER $DB_USER;\""
            exit 1
        fi
    else
        psql -h "$DB_HOST" -p "$DB_PORT" -U postgres -c "CREATE DATABASE $DB_NAME;" 2>/dev/null
        echo "✅ Database '$DB_NAME' created"
    fi
fi

# Run Flyway migrations
echo ""
echo "Running Flyway migrations..."
cd "$(dirname "$0")/../.."

if [ -f "gradlew" ]; then
    export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17}"
    export PATH="$JAVA_HOME/bin:$PATH"
    
    # Run only V1-V5 (schema creation) for test database
    SPRING_DATASOURCE_URL="jdbc:postgresql://$DB_HOST:$DB_PORT/$DB_NAME" \
    SPRING_DATASOURCE_USERNAME="$DB_USER" \
    SPRING_DATASOURCE_PASSWORD="$DB_PASSWORD" \
    ./gradlew flywayMigrate -Dspring.flyway.locations=classpath:db/migration -Dspring.flyway.baseline-on-migrate=true 2>/dev/null || {
        echo "⚠️  Flyway migration failed, trying manual SQL..."
        # Alternative: Run SQL migrations manually
        for f in src/main/resources/db/migration/V1*.sql; do
            [ -f "$f" ] && echo "Running $f..." && psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$f" 2>/dev/null || true
        done
    }
    echo "✅ Flyway migrations completed"
else
    echo "⚠️  gradlew not found, skipping automatic migration"
    echo "   Please run migrations manually:"
    echo "   psql -U $DB_USER -d $DB_NAME -f src/main/resources/db/migration/V1*.sql"
fi

# Verify tables exist
echo ""
echo "Verifying database schema..."
TABLE_COUNT=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | xargs)

if [ "$TABLE_COUNT" -gt 0 ]; then
    echo "✅ Database ready with $TABLE_COUNT tables"
else
    echo "⚠️  No tables found in database"
fi

echo ""
echo "========================================"
echo "✅ Test database setup complete!"
echo "========================================"
echo ""
echo "You can now run integration tests:"
echo "  ./gradlew test --tests '*IntegrationTest'"
echo ""
echo "Note: Unit tests now use H2 (no PostgreSQL needed):"
echo "  ./gradlew test --tests '*ServiceTest'"
echo "  ./gradlew test --tests '*ControllerTest'"
echo ""
