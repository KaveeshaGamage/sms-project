#!/bin/bash

echo "========================================="
echo "í´„ RESETTING TEST ENVIRONMENT"
echo "========================================="

# Stop and remove everything
echo "í³Œ Stopping and removing all test containers..."
docker-compose -f docker-compose.test.yml down -v
docker-compose -f docker-compose.test.yml down --remove-orphans

# Clean up any remaining containers
echo "í³Œ Cleaning up..."
docker rm -f $(docker ps -a | grep "test-" | awk '{print $1}') 2>/dev/null

# Start fresh
echo "í³Œ Starting fresh test environment..."
docker-compose -f docker-compose.test.yml up -d

echo "í³Œ Waiting for services to initialize (30 seconds)..."
sleep 30

echo ""
echo "========================================="
echo "í³Š TEST ENVIRONMENT STATUS"
echo "========================================="
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep test

echo ""
echo "========================================="
echo "âœ… Test environment is ready!"
echo ""
echo "í³Œ Test these endpoints:"
echo "   Auth Service:     curl http://localhost:5011/health"
echo "   History Service:  curl http://localhost:5012/health"
echo "   Course Service:   curl http://localhost:5013/api/courses"
echo "   Student Service:  curl http://localhost:5014/api/students"
echo "========================================="
