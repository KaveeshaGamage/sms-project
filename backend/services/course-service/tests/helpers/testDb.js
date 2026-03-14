// backend/services/course-service/__tests__/helpers/testDb.js
const mysql = require('mysql2/promise');

class TestDbHelper {
  static pool = null;

  static async setup() {
    this.pool = await mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'test_user',
      password: process.env.DB_PASSWORD || 'test_password',
      database: process.env.DB_NAME || 'course_test_db',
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
      await this.pool.execute('DELETE FROM courses');
    } catch (err) {
      console.log('Courses table may not exist');
    }
  }

  static async createTestCourse(overrides = {}) {
    const defaultCourse = {
      code: `CS${Math.floor(Math.random() * 1000)}`,
      name: 'Test Course',
      credits: 3,
      department: 'Computer Science',
      description: 'Test course description'
    };

    const course = { ...defaultCourse, ...overrides };
    
    const [result] = await this.pool.execute(
      'INSERT INTO courses (code, name, credits, department, description) VALUES (?, ?, ?, ?, ?)',
      [course.code, course.name, course.credits, course.department, course.description]
    );

    return { id: result.insertId, ...course };
  }

  static async createMultipleCourses(count) {
    const courses = [];
    for (let i = 0; i < count; i++) {
      courses.push(await this.createTestCourse({
        code: `CS${100 + i}`,
        name: `Course ${i}`,
        department: i % 2 === 0 ? 'CS' : 'Math'
      }));
    }
    return courses;
  }
}

module.exports = TestDbHelper;