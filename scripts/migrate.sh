#!/bin/bash

# Database Migration Script
# Usage: ./scripts/migrate.sh [command]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Function to display usage
usage() {
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  prisma:generate    Generate Prisma client"
    echo "  prisma:migrate     Run Prisma migrations"
    echo "  prisma:studio      Open Prisma Studio"
    echo "  prisma:reset       Reset database and run migrations"
    echo "  seed               Seed the database"
    echo "  help               Display this help message"
    echo ""
}

# Check if command is provided
if [ -z "$1" ]; then
    usage
    exit 1
fi

case "$1" in
    prisma:generate)
        echo -e "${YELLOW}Generating Prisma client...${NC}"
        npx prisma generate
        echo -e "${GREEN}Prisma client generated successfully!${NC}"
        ;;
    
    prisma:migrate)
        echo -e "${YELLOW}Running Prisma migrations...${NC}"
        npx prisma migrate dev
        echo -e "${GREEN}Migrations completed successfully!${NC}"
        ;;
    
    prisma:studio)
        echo -e "${YELLOW}Opening Prisma Studio...${NC}"
        npx prisma studio
        ;;
    
    prisma:reset)
        echo -e "${RED}Warning: This will reset your database!${NC}"
        read -p "Are you sure? (y/N) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo -e "${YELLOW}Resetting database...${NC}"
            npx prisma migrate reset --force
            echo -e "${GREEN}Database reset successfully!${NC}"
        else
            echo "Aborted."
        fi
        ;;
    
    seed)
        echo -e "${YELLOW}Seeding database...${NC}"
        npm run seed
        echo -e "${GREEN}Database seeded successfully!${NC}"
        ;;
    
    help)
        usage
        ;;
    
    *)
        echo -e "${RED}Unknown command: $1${NC}"
        usage
        exit 1
        ;;
esac
