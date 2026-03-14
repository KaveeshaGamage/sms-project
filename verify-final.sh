#!/bin/bash

echo "========================================="
echo "Ì¥ç FINAL VERIFICATION - ALL DATABASES"
echo "========================================="

echo ""
echo "Ì≥ä AUTH TEST DATABASE:"
docker exec test-mysql-auth mysql -u test_user -ptest_password -e "
  SELECT 'Database:' as '';
  SELECT DATABASE();
  USE auth_test_db;
  SELECT 'Tables:' as '';
  SHOW TABLES;
  SELECT 'Users:' as '', COUNT(*) FROM users;
  SELECT 'Activity Logs:' as '', COUNT(*) FROM activity_logs;
" 2>/dev/null || echo "‚ùå Auth DB not accessible"

echo ""
echo "Ì≥ä HISTORY TEST DATABASE:"
docker exec test-mysql-history mysql -u test_user -ptest_password -e "
  SELECT 'Database:' as '';
  SELECT DATABASE();
  USE history_test_db;
  SELECT 'Tables:' as '';
  SHOW TABLES;
  SELECT 'Users:' as '', COUNT(*) FROM users;
  SELECT 'Activity Logs:' as '', COUNT(*) FROM activity_logs;
" 2>/dev/null || echo "‚ùå History DB not accessible"

echo ""
echo "Ì≥ä COURSE TEST DATABASE:"
docker exec test-mysql-course mysql -u test_user -ptest_password -e "
  SELECT 'Database:' as '';
  SELECT DATABASE();
  USE course_test_db;
  SELECT 'Tables:' as '';
  SHOW TABLES;
  SELECT 'Users:' as '', COUNT(*) FROM users;
  SELECT 'Courses:' as '', COUNT(*) FROM courses;
  SELECT 'Activity Logs:' as '', COUNT(*) FROM activity_logs;
" 2>/dev/null || echo "‚ùå Course DB not accessible"

echo ""
echo "Ì≥ä STUDENT TEST DATABASE:"
docker exec test-mysql-student mysql -u test_user -ptest_password -e "
  SELECT 'Database:' as '';
  SELECT DATABASE();
  USE student_test_db;
  SELECT 'Tables:' as '';
  SHOW TABLES;
  SELECT 'Users:' as '', COUNT(*) FROM users;
  SELECT 'Students:' as '', COUNT(*) FROM students;
  SELECT 'Activity Logs:' as '', COUNT(*) FROM activity_logs;
" 2>/dev/null || echo "‚ùå Student DB not accessible"

echo ""
echo "========================================="
echo "Ì≥ã RUNNING CONTAINERS:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep test
