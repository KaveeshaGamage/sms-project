#!/bin/bash

echo "========================================="
echo "âœ… TEST ENVIRONMENT VERIFICATION"
echo "========================================="
echo ""

# Test Auth Service
echo "í³Š Auth Service (port 5011):"
curl -s http://localhost:5011/health | grep -o "OK" && echo "  âœ“ Auth health check passed" || echo "  âœ— Auth failed"
echo ""

# Test History Service
echo "í³Š History Service (port 5012):"
curl -s http://localhost:5012/health | grep -o "OK" && echo "  âœ“ History health check passed" || echo "  âœ— History failed"
echo ""

# Test Course Service
echo "í³Š Course Service (port 5013):"
COURSE_COUNT=$(curl -s http://localhost:5013/api/courses | grep -o '"id":[0-9]*' | wc -l)
echo "  âœ“ Found $COURSE_COUNT courses"
echo ""

# Test Student Service
echo "í³Š Student Service (port 5014):"
echo -n "  Students endpoint: "
curl -s http://localhost:5014/api/students | grep -o "success" && echo "âœ“" || echo "âœ—"
echo -n "  Courses endpoint: "
curl -s http://localhost:5014/api/courses | grep -o "success" && echo "âœ“" || echo "âœ—"
echo ""

echo "========================================="
echo "í³‹ Running Containers:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep test
echo "========================================="
echo "í¾‰ Your test environment is ready to use!"
