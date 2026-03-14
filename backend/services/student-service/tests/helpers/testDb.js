// backend/services/student-service/__tests__/helpers/testDb.js
const mysql = require('mysql2/promise');

class TestDbHelper {
  static pool = null;

  static async setup() {
    this.pool = await mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'test_user',
      password: process.env.DB_PASSWORD || 'test_password',
      database: process.env.DB_NAME || 'student_test_db',
      waitForConnections: true,
      connectionLimit: 5
    });
    return this.pool;
  }

  static async teardown() {
    if (this.pool) {
      await this.pool.end();
    }
  }

  static async clearTables() {
    try {
      await this.pool.execute('DELETE FROM enrollments');
    } catch (err) {
      console.log('Enrollments table may not exist');
    }
    try {
      await this.pool.execute('DELETE FROM students');
    } catch (err) {
      console.log('Students table may not exist');
    }
  }

  static async createTestStudent(overrides = {}) {
    const defaultStudent = {
      student_id: `ST${Math.floor(Math.random() * 1000)}`,
      name: 'Test Student',
      email: `student${Math.floor(Math.random() * 1000)}@test.com`,
      phone: '555-1234',
      address: '123 Test St',
      date_of_birth: '2000-01-01'
    };

    const student = { ...defaultStudent, ...overrides };
    
    const [result] = await this.pool.execute(
      'INSERT INTO students (student_id, name, email, phone, address, date_of_birth) VALUES (?, ?, ?, ?, ?, ?)',
      [student.student_id, student.name, student.email, student.phone, student.address, student.date_of_birth]
    );

    return { id: result.insertId, ...student };
  }

  static async createTestEnrollment(studentId, overrides = {}) {
    const defaultEnrollment = {
      student_id: studentId,
      course_id: Math.floor(Math.random() * 1000),
      course_name: 'Test Course',
      course_code: `CS${Math.floor(Math.random() * 1000)}`,
      semester: 'Fall 2024',
      status: 'enrolled',
      enrollment_date: new Date().toISOString().split('T')[0]
    };

    const enrollment = { ...defaultEnrollment, ...overrides };
    
    try {
      const [result] = await this.pool.execute(
        'INSERT INTO enrollments (student_id, course_id, course_name, course_code, semester, status, enrollment_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          enrollment.student_id, enrollment.course_id, enrollment.course_name, 
          enrollment.course_code, enrollment.semester, enrollment.status, 
          enrollment.enrollment_date
        ]
      );
      return { id: result.insertId, ...enrollment };
    } catch (err) {
      console.log('Enrollment table may not exist:', err.message);
      return null;
    }
  }

  static async createMultipleStudents(count) {
    const students = [];
    for (let i = 0; i < count; i++) {
      students.push(await this.createTestStudent({
        student_id: `ST${100 + i}`,
        name: `Student ${i}`,
        email: `student${i}@test.com`
      }));
    }
    return students;
  }
}

module.exports = TestDbHelper;