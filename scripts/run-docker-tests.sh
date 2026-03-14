#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   Docker Test Runner${NC}"
echo -e "${BLUE}========================================${NC}"

# Function to run tests for a service
run_service_tests() {
    local service=$1
    echo -e "\n${YELLOW}🧪 Testing $service...${NC}"
    
    # Run the service tests
    docker-compose -f docker-compose.test.yml up --abort-on-container-exit "$service-test"
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ $service tests passed${NC}"
        return 0
    else
        echo -e "${RED}❌ $service tests failed${NC}"
        return 1
    fi
}

# Clean up before starting
echo -e "${YELLOW}🧹 Cleaning up old test containers...${NC}"
docker-compose -f docker-compose.test.yml down -v 2>/dev/null

# Build test images
echo -e "${YELLOW}🔨 Building test images...${NC}"
docker-compose -f docker-compose.test.yml build

# Track failures
FAILED=0

# Run tests for each service
run_service_tests "auth-service" || FAILED=1
run_service_tests "history-service" || FAILED=1
run_service_tests "course-service" || FAILED=1

# Show coverage summary
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}   Coverage Summary${NC}"
echo -e "${BLUE}========================================${NC}"

# Copy coverage reports
mkdir -p coverage-reports
docker cp test-auth-service:/usr/src/app/coverage ./coverage-reports/auth-service 2>/dev/null || true
docker cp test-history-service:/usr/src/app/coverage ./coverage-reports/history-service 2>/dev/null || true
docker cp test-course-service:/usr/src/app/coverage ./coverage-reports/course-service 2>/dev/null || true

echo -e "${GREEN}Coverage reports saved to ./coverage-reports/${NC}"

# Clean up
echo -e "\n${YELLOW}🧹 Cleaning up...${NC}"
docker-compose -f docker-compose.test.yml down -v

# Final result
echo -e "\n${BLUE}========================================${NC}"
if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✅ All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}❌ Some tests failed!${NC}"
    exit 1
fi