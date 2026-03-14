# Student Management System - Microservice Backend

This is a microservice-based backend for a Student Management System with four independent services, each with its own database.

## Architecture

- **API Gateway** (Port 5000) - Routes requests to appropriate services
- **Auth Service** (Port 5001) - Handles authentication (Database: auth_db)
- **Student Service** (Port 5002) - Manages student data (Database: student_db)
- **Course Service** (Port 5003) - Manages course data (Database: course_db)
- **History Service** (Port 5004) - Tracks course history (Database: history_db)

## Database Setup

1. Install MySQL on your system
2. Create the databases:
```sql
CREATE DATABASE auth_db;
CREATE DATABASE student_db;
CREATE DATABASE course_db;
CREATE DATABASE history_db;