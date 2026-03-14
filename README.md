Student Management System (SMS)

A comprehensive microservices-based Student Management System with React frontend and Node.js backend. The system provides complete student and course management with authentication, audit logging, and a modern web interface.

📋 Table of Contents

    Project Overview

    Architecture

    Features

    Tech Stack

    Prerequisites

    Installation

    Running the Application

    API Documentation

    Testing

    Database Schema

    Docker Commands

    Project Structure

    Contributing

    License

📋 Project Overview

The Student Management System (SMS) is a full-stack application designed to manage students, courses, and enrollments in an educational institution. It features role-based access control, comprehensive audit logging, and a modern responsive UI.
🏗️ Architecture

The system uses a microservices architecture with an API gateway:
text

                    ┌─────────────────┐
                    │   React Frontend│
                    │    (Port 5173)  │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   API Gateway   │
                    │    (Port 5000)  │
                    └────────┬────────┘
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│ Auth Service  │  │Student Service│  │Course Service │
│  (Port 5001)  │  │  (Port 5002)  │  │  (Port 5003)  │
└───────┬───────┘  └───────┬───────┘  └───────┬───────┘
        │                  │                  │
┌───────▼───────┐  ┌───────▼───────┐  ┌───────▼───────┐
│  MySQL Auth   │  │ MySQL Student │  │ MySQL Course  │
│  (Port 3307)  │  │  (Port 3308)  │  │  (Port 3309)  │
└───────────────┘  └───────────────┘  └───────────────┘
                    ┌───────────────┐
                    │History Service│
                    │  (Port 5004)  │
                    └───────┬───────┘
                    ┌───────▼───────┐
                    │ MySQL History │
                    │  (Port 3310)  │
                    └───────────────┘

Services Overview
Service	Port	Description	Database Port
API Gateway	5000	Central entry point for all API requests	-
Auth Service	5001	Authentication, authorization, user management	3307
Student Service	5002	Student registration and management	3308
Course Service	5003	Course creation and management	3309
History Service	5004	Audit logging and activity tracking	3310
Frontend	5173	React-based user interface	-
🎯 Features
✅ Authentication & Authorization

    JWT-based authentication

    Role-based access control (Admin, Lecturer, Staff)

    Secure password hashing with bcrypt

    Session management

    Protected routes

✅ Student Management

    Register new students

    View all students with filtering

    View individual student details

    Update student information

    Delete students

    Track student enrollment status

✅ Course Management

    Create new courses

    View all courses with participant counts

    View individual course details

    Update course information

    Delete courses

    Track course enrollments

✅ Enrollment Management

    Enroll students in courses

    Track enrollment status (active, completed, dropped)

    View student course history

    View course participant lists

    Grade management

✅ Audit Trail

    Log all user activities

    Track authentication events

    Monitor data changes

    View activity logs with filters

    Course history tracking

✅ User Interface

    Responsive design for all devices

    Modern, intuitive interface

    Real-time updates

    Form validation

    Error handling with user-friendly messages

    Loading states and animations

🛠️ Tech Stack
Frontend

    React 18 - UI library

    Vite - Build tool and development server

    React Router DOM - Routing

    Axios - HTTP client

    CSS Modules - Styling

    React Icons - Icon library

Backend

    Node.js - Runtime environment

    Express - Web framework

    MySQL2 - Database driver

    JWT - Authentication tokens

    Bcrypt - Password hashing

    CORS - Cross-origin resource sharing

DevOps & Tools

    Docker - Containerization

    Docker Compose - Multi-container orchestration

    Git - Version control

    Jest - Testing framework

    Postman - API testing

📦 Prerequisites

Before installing, ensure you have the following installed:

    Node.js (v18 or higher)

    Docker (v20 or higher)

    Docker Compose (v2 or higher)

    MySQL (v8.0 or higher) - if running locally

    Git - for version control

    npm or yarn - package manager

🔧 Installation
Method 1: Using Docker (Recommended)

    Clone the repository
    bash

   https://github.com/KaveeshaGamage/sms-project.git
    cd sms-project

    Create environment configuration

    Create a .env file in the root directory:
    env

    # JWT Configuration
    JWT_SECRET=4b1e2e9b43b00961d5c0368f3423d38e880b621c76c61a2b06f10c4398be09389512c33f793fda6f074b198675565c065722ec18fabbe5fbe9d0ea89cc07fa6b

    # Database Passwords
    MYSQL_ROOT_PASSWORD=Kaveesha@11

    # API URLs (for frontend)
    VITE_API_URL=http://localhost:5000/api

    Start all services
    bash

    docker-compose up -d

    Verify services are running
    bash

    docker-compose ps

    Access the application

        Frontend: http://localhost:5173

        API Gateway: http://localhost:5000

        Auth Service: http://localhost:5001

        Student Service: http://localhost:5002

        Course Service: http://localhost:5003

        History Service: http://localhost:5004

Method 2: Local Development

    Clone the repository
    bash

    git clone https://github.com/yourusername/sms-project.git
    cd sms-project

    Set up databases

    Create MySQL databases:
    sql

    CREATE DATABASE auth_db;
    CREATE DATABASE student_db;
    CREATE DATABASE course_db;
    CREATE DATABASE history_db;

    Install backend dependencies

    For each service:
    bash

    # Auth Service
    cd backend/services/auth-service
    npm install

    # Student Service
    cd ../student-service
    npm install

    # Course Service
    cd ../course-service
    npm install

    # History Service
    cd ../history-service
    npm install

    # API Gateway
    cd ../../api-gateway
    npm install

    Install frontend dependencies
    bash

    cd frontend
    npm install

    Configure environment variables

    Create .env files for each service (see examples in each service directory)

    Start services in separate terminals
    bash

    # Terminal 1 - Auth Service
    cd backend/services/auth-service
    npm run dev

    # Terminal 2 - Student Service
    cd backend/services/student-service
    npm run dev

    # Terminal 3 - Course Service
    cd backend/services/course-service
    npm run dev

    # Terminal 4 - History Service
    cd backend/services/history-service
    npm run dev

    # Terminal 5 - API Gateway
    cd backend/api-gateway
    npm run dev

    # Terminal 6 - Frontend
    cd frontend
    npm run dev

🚀 Running the Application
Docker Commands
bash

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f auth-service

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Rebuild services
docker-compose build

# Restart specific service
docker-compose restart auth-service

# Scale a service
docker-compose up -d --scale student-service=2

Test Environment
bash

# Start test environment
docker-compose -f docker-compose.test.yml up -d

# Test services
curl http://localhost:5011/health
curl http://localhost:5012/health
curl http://localhost:5013/api/courses
curl http://localhost:5014/api/students

# View test logs
docker-compose -f docker-compose.test.yml logs -f

# Stop test environment
docker-compose -f docker-compose.test.yml down

📚 API Documentation
Authentication Service (Port 5001)
Public Endpoints
Method	Endpoint	Description	Request Body	Response
POST	/api/auth/login	User login	{ "email": "string", "password": "string" }	{ "success": true, "token": "jwt_token", "user": {...} }
POST	/api/auth/register	Register new user	{ "email": "string", "password": "string", "name": "string", "role": "string" }	{ "success": true, "message": "User created" }
POST	/api/auth/logout	User logout	-	{ "success": true, "message": "Logged out" }
GET	/health	Health check	-	{ "status": "OK", "service": "auth-service" }
Admin Endpoints (Requires Admin Token)
Method	Endpoint	Description	Request Body	Response
GET	/api/admin/users	Get all users	-	{ "success": true, "users": [...] }
GET	/api/admin/users/:id	Get user by ID	-	{ "success": true, "user": {...} }
POST	/api/admin/register	Register new admin	{ "email": "string", "password": "string", "name": "string" }	{ "success": true, "message": "Admin created" }
PUT	/api/admin/users/:id	Update user	{ "name": "string", "role": "string" }	{ "success": true, "message": "User updated" }
DELETE	/api/admin/users/:id	Delete user	-	{ "success": true, "message": "User deleted" }
Student Service (Port 5002)
Method	Endpoint	Description	Request Body	Response
GET	/api/students	Get all students	-	{ "success": true, "students": [...] }
GET	/api/students/:id	Get student by ID	-	{ "success": true, "student": {...} }
POST	/api/students	Create student	{ "name": "string", "email": "string", "studentId": "string", "department": "string" }	{ "success": true, "studentId": "id" }
PUT	/api/students/:id	Update student	{ "name": "string", "email": "string", "department": "string" }	{ "success": true, "message": "Student updated" }
DELETE	/api/students/:id	Delete student	-	{ "success": true, "message": "Student deleted" }
GET	/api/students/:id/courses	Get student courses	-	{ "success": true, "courses": [...] }
POST	/api/students/:id/enroll	Enroll in course	{ "courseId": "number" }	{ "success": true, "message": "Enrolled" }
Course Service (Port 5003)
Method	Endpoint	Description	Request Body	Response
GET	/api/courses	Get all courses	-	{ "success": true, "courses": [...] }
GET	/api/courses/:id	Get course by ID	-	{ "success": true, "course": {...} }
POST	/api/courses	Create course	{ "code": "string", "name": "string", "credits": "number", "department": "string" }	{ "success": true, "courseId": "id" }
PUT	/api/courses/:id	Update course	{ "code": "string", "name": "string", "credits": "number", "department": "string" }	{ "success": true, "message": "Course updated" }
DELETE	/api/courses/:id	Delete course	-	{ "success": true, "message": "Course deleted" }
GET	/api/courses/:id/students	Get enrolled students	-	{ "success": true, "students": [...] }
GET	/health	Health check	-	{ "status": "OK", "service": "course-service" }
History Service (Port 5004)
Method	Endpoint	Description	Response
GET	/api/history/activities	Get all activity logs	{ "success": true, "activities": [...] }
GET	/api/history/activities/:id	Get activity by ID	{ "success": true, "activity": {...} }
GET	/api/course-history/student/:id	Get student course history	{ "success": true, "history": [...] }
GET	/health	Health check	{ "status": "OK", "service": "history-service" }
🧪 Testing
Unit Tests
bash

# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run specific service tests
cd backend/services/auth-service
npm test

# Run tests in watch mode
npm test -- --watch

Test Environment

The project includes a complete test environment with isolated databases:
bash

# Start test environment
docker-compose -f docker-compose.test.yml up -d

# Test databases run on different ports:
# - Auth Test DB: 3311
# - History Test DB: 3312
# - Course Test DB: 3313
# - Student Test DB: 3410

# Test services run on:
# - Auth Test: 5011
# - History Test: 5012
# - Course Test: 5013
# - Student Test: 5014

# Run API tests
curl http://localhost:5011/health
curl http://localhost:5012/health
curl http://localhost:5013/api/courses
curl http://localhost:5014/api/students

# Stop test environment
docker-compose -f docker-compose.test.yml down

Sample Test Data

The test environment automatically populates with:

Auth Test DB:

    3 users (admin, teacher, student)

    5 activity logs

History Test DB:

    3 users

    5 activity logs

Course Test DB:

    3 users

    4 courses (CS101, CS201, MATH101, ENG101)

    8 activity logs

Student Test DB:

    4 users

    2 students

    4 courses

    4 enrollments

🗄️ Database Schema
Auth Database
sql

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role ENUM('admin', 'lecturer', 'staff') DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action_type ENUM('login', 'logout', 'create', 'update', 'delete') NOT NULL,
  description TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

Student Database
sql

CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  department VARCHAR(100),
  enrollment_date DATE,
  status ENUM('active', 'graduated', 'suspended') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT,
  course_id INT,
  enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('active', 'completed', 'dropped') DEFAULT 'active',
  grade VARCHAR(2),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE KEY unique_enrollment (student_id, course_id)
);

Course Database
sql

CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  credits INT DEFAULT 3,
  department VARCHAR(100),
  teacher_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE student_courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  status ENUM('enrolled', 'completed', 'dropped') DEFAULT 'enrolled',
  enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  grade VARCHAR(2),
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (course_id) REFERENCES courses(id),
  UNIQUE KEY unique_enrollment (student_id, course_id)
);

History Database
sql

CREATE TABLE activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action_type ENUM('student','course','payment','system','report','search') NOT NULL,
  description TEXT,
  link VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_action_type (action_type),
  INDEX idx_created_at (created_at)
);

🐳 Docker Commands
bash

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f auth-service

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Rebuild services
docker-compose build

# Restart specific service
docker-compose restart auth-service

# Scale a service
docker-compose up -d --scale student-service=2

# Check container status
docker-compose ps

# Execute command in running container
docker-compose exec auth-service bash

# Run tests
docker-compose -f docker-compose.test.yml up

📁 Project Structure
text

sms-project/
├── frontend/                 # React frontend
│   ├── public/               # Static files
│   ├── src/
│   │   ├── components/       # UI components
│   │   │   ├── Header.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── PrivateRoute.jsx
│   │   │   └── ...
│   │   ├── pages/            # Page components
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── StudentPage.jsx
│   │   │   ├── CoursePage.jsx
│   │   │   └── ...
│   │   ├── styles/           # CSS modules
│   │   ├── App.jsx           # Main app
│   │   └── main.jsx          # Entry point
│   └── package.json
├── backend/
│   ├── api-gateway/          # API Gateway service
│   │   ├── routes/           # Gateway routes
│   │   ├── middleware/       # Gateway middleware
│   │   ├── server.js         # Entry point
│   │   └── package.json
│   ├── services/
│   │   ├── auth-service/     # Authentication service
│   │   │   ├── routes/       # Auth routes
│   │   │   ├── middleware/   # Auth middleware
│   │   │   ├── models/       # Database models
│   │   │   ├── scripts/      # Setup scripts
│   │   │   ├── index.js      # Entry point
│   │   │   └── package.json
│   │   ├── student-service/  # Student management
│   │   │   ├── routes/       # Student routes
│   │   │   ├── models/       # Database models
│   │   │   ├── scripts/      # Setup scripts
│   │   │   ├── index.js      # Entry point
│   │   │   └── package.json
│   │   ├── course-service/   # Course management
│   │   │   ├── routes/       # Course routes
│   │   │   ├── models/       # Database models
│   │   │   ├── scripts/      # Setup scripts
│   │   │   ├── index.js      # Entry point
│   │   │   └── package.json
│   │   └── history-service/  # Audit logging
│   │       ├── routes/       # History routes
│   │       ├── models/       # Database models
│   │       ├── scripts/      # Setup scripts
│   │       ├── index.js      # Entry point
│   │       └── package.json
│   └── shared/               # Shared utilities
│       ├── utils/            # Common functions
│       └── middleware/       # Common middleware
├── database/                 # SQL initialization scripts
│   ├── init-auth.sql
│   ├── init-student.sql
│   ├── init-course.sql
│   └── init-history.sql
├── docker-compose.yml        # Main compose file
├── docker-compose.test.yml   # Test compose file
├── .env                      # Environment variables
├── .gitignore                # Git ignore file
└── README.md                 # This file

🤝 Contributing

    Fork the repository

    Create a feature branch
    bash

    git checkout -b feature/amazing-feature

    Commit your changes
    bash

    git commit -m 'Add some amazing feature'

    Push to the branch
    bash

    git push origin feature/amazing-feature

    Open a Pull Request

Development Guidelines

    Follow existing code style

    Write tests for new features

    Update documentation

    Use meaningful commit messages

    Create feature branches for each change

📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
text

MIT License

Copyright (c) 2026 [Your Name]

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

👥 Team

    Kaveesha Gamage - Lead Developer

    GitHub: @KaveeshaGamage

    Email: kaveeshagamage2@gmail.com

🙏 Acknowledgments

    Course instructors and supervisors

    Open source community

    All contributors and testers

📊 Project Status

✅ Complete - All core features implemented
✅ Tested - Unit tests and integration tests passing
✅ Documented - Comprehensive documentation
✅ Containerized - Docker support for easy deployment
✅ Scalable - Microservices architecture
