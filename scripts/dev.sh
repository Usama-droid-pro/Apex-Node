#!/usr/bin/env bash

# ==========================================================================
# 🚀 Development Startup Script
# ==========================================================================
# Starts MongoDB + Redis via Docker, waits for them to be healthy,
# then starts the Node.js app with hot-reload.
#
# Usage:
#   npm run dev:start          — Start services + app
#   npm run dev:start:tools    — Start services + admin UIs + app
#   npm run dev:stop           — Stop all services
# ==========================================================================

set -e

# Colors for pretty logs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Project root (one level up from scripts/)
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE_FILE="$PROJECT_ROOT/docker-compose.services.yml"

# Parse arguments
WITH_TOOLS=false
ACTION="start"

for arg in "$@"; do
    case $arg in
        --tools)   WITH_TOOLS=true ;;
        --stop)    ACTION="stop" ;;
        --status)  ACTION="status" ;;
        *)         ;;
    esac
done

# --------------------------------------------------------------------------
# Helper Functions
# --------------------------------------------------------------------------

log_header() {
    echo ""
    echo -e "${BOLD}${BLUE}══════════════════════════════════════════════════════════════${NC}"
    echo -e "${BOLD}${BLUE}  $1${NC}"
    echo -e "${BOLD}${BLUE}══════════════════════════════════════════════════════════════${NC}"
    echo ""
}

log_step() {
    echo -e "${CYAN}  ➤ ${NC}$1"
}

log_success() {
    echo -e "${GREEN}  ✅ $1${NC}"
}

log_warn() {
    echo -e "${YELLOW}  ⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}  ❌ $1${NC}"
}

log_info() {
    echo -e "${BLUE}  ℹ️  $1${NC}"
}

# --------------------------------------------------------------------------
# Check prerequisites
# --------------------------------------------------------------------------
check_prerequisites() {
    log_step "Checking prerequisites..."

    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed. Please install Docker Desktop."
        exit 1
    fi

    if ! docker info &> /dev/null 2>&1; then
        log_error "Docker is not running. Please start Docker Desktop."
        exit 1
    fi

    if ! command -v node &> /dev/null; then
        log_error "Node.js is not installed."
        exit 1
    fi

    if [ ! -f "$PROJECT_ROOT/.env" ]; then
        log_warn ".env file not found. Copying from .env.example..."
        cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
        log_info "Please update .env with your configuration."
    fi

    if [ ! -d "$PROJECT_ROOT/node_modules" ]; then
        log_warn "node_modules not found. Running npm install..."
        cd "$PROJECT_ROOT" && npm install
    fi

    log_success "Prerequisites OK"
}

# --------------------------------------------------------------------------
# Start services
# --------------------------------------------------------------------------
start_services() {
    log_header "🐳 Starting Docker Services"

    if [ "$WITH_TOOLS" = true ]; then
        log_step "Starting MongoDB + Redis + Admin Tools..."
        docker compose -f "$COMPOSE_FILE" --profile tools up -d
    else
        log_step "Starting MongoDB + Redis..."
        docker compose -f "$COMPOSE_FILE" up -d
    fi

    log_success "Docker containers started"
}

# --------------------------------------------------------------------------
# Wait for services to be healthy
# --------------------------------------------------------------------------
wait_for_services() {
    log_header "⏳ Waiting for Services to be Ready"

    # Wait for MongoDB
    log_step "Waiting for MongoDB..."
    local retries=0
    local max_retries=30
    while [ $retries -lt $max_retries ]; do
        if docker exec template-mongo mongosh --eval "db.runCommand('ping').ok" --quiet 2>/dev/null | grep -q "1"; then
            log_success "MongoDB is ready"
            break
        fi
        retries=$((retries + 1))
        if [ $retries -eq $max_retries ]; then
            log_error "MongoDB failed to start after ${max_retries}s"
            exit 1
        fi
        sleep 1
    done

    # Wait for Redis
    log_step "Waiting for Redis..."
    retries=0
    while [ $retries -lt $max_retries ]; do
        if docker exec template-redis redis-cli ping 2>/dev/null | grep -q "PONG"; then
            log_success "Redis is ready"
            break
        fi
        retries=$((retries + 1))
        if [ $retries -eq $max_retries ]; then
            log_error "Redis failed to start after ${max_retries}s"
            exit 1
        fi
        sleep 1
    done

    echo ""
    log_success "All services are healthy!"
}

# --------------------------------------------------------------------------
# Show status summary
# --------------------------------------------------------------------------
show_status() {
    log_header "📊 Service Status"

    echo -e "  ${BOLD}Service             Port       Status${NC}"
    echo -e "  ─────────────────────────────────────────"

    # MongoDB
    if docker exec template-mongo mongosh --eval "db.runCommand('ping').ok" --quiet 2>/dev/null | grep -q "1"; then
        echo -e "  MongoDB             ${GREEN}27017      ● Running${NC}"
    else
        echo -e "  MongoDB             ${RED}27017      ○ Stopped${NC}"
    fi

    # Redis
    if docker exec template-redis redis-cli ping 2>/dev/null | grep -q "PONG"; then
        echo -e "  Redis               ${GREEN}6379       ● Running${NC}"
    else
        echo -e "  Redis               ${RED}6379       ○ Stopped${NC}"
    fi

    # Mongo Express
    if [ "$WITH_TOOLS" = true ] || docker ps --format '{{.Names}}' 2>/dev/null | grep -q "template-mongo-express"; then
        if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "template-mongo-express"; then
            echo -e "  Mongo Express       ${GREEN}8081       ● Running${NC}"
        else
            echo -e "  Mongo Express       ${RED}8081       ○ Stopped${NC}"
        fi
    fi

    # Redis Commander
    if [ "$WITH_TOOLS" = true ] || docker ps --format '{{.Names}}' 2>/dev/null | grep -q "template-redis-commander"; then
        if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "template-redis-commander"; then
            echo -e "  Redis Commander     ${GREEN}8082       ● Running${NC}"
        else
            echo -e "  Redis Commander     ${RED}8082       ○ Stopped${NC}"
        fi
    fi

    echo ""
}

# --------------------------------------------------------------------------
# Start the Node.js app
# --------------------------------------------------------------------------
start_app() {
    log_header "🚀 Starting Node.js Application"

    echo -e "  ${BOLD}Endpoints:${NC}"
    echo -e "  ─────────────────────────────────────────"
    echo -e "  ${GREEN}App:${NC}              http://localhost:3000"
    echo -e "  ${GREEN}API:${NC}              http://localhost:3000/api/v1"
    echo -e "  ${GREEN}Health:${NC}           http://localhost:3000/health"
    if [ "$WITH_TOOLS" = true ]; then
        echo -e "  ${GREEN}Mongo Express:${NC}    http://localhost:8081"
        echo -e "  ${GREEN}Redis Commander:${NC}  http://localhost:8082"
    fi
    echo ""
    echo -e "  ${YELLOW}Press Ctrl+C to stop the app (services keep running)${NC}"
    echo -e "  ${YELLOW}Run 'npm run dev:stop' to stop everything${NC}"
    echo ""

    # Run the app with ts-node-dev
    cd "$PROJECT_ROOT"
    npx ts-node-dev --respawn --transpile-only -r tsconfig-paths/register src/server.ts
}

# --------------------------------------------------------------------------
# Stop everything
# --------------------------------------------------------------------------
stop_all() {
    log_header "🛑 Stopping All Services"

    log_step "Stopping Docker services..."
    docker compose -f "$COMPOSE_FILE" --profile tools down 2>/dev/null || true

    log_success "All services stopped"
    echo ""
}

# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------
main() {
    case $ACTION in
        start)
            log_header "🚀 Node.js Template — Development Environment"
            echo -e "  ${BOLD}Starting at:${NC} $(date '+%Y-%m-%d %H:%M:%S')"
            echo ""

            check_prerequisites
            start_services
            wait_for_services
            show_status
            start_app
            ;;
        stop)
            stop_all
            ;;
        status)
            show_status
            ;;
    esac
}

# Handle Ctrl+C gracefully (don't stop Docker services)
trap '' INT

main
