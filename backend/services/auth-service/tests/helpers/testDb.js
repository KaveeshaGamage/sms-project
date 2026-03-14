// backend/services/auth-service/__tests__/helpers/testDb.js
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

class TestDbHelper {
  static pool = null;

  static async setup() {
    this.pool = await mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'test_user',
      password: process.env.DB_PASSWORD || 'test_password',
      database: process.env.DB_NAME || 'auth_test_db',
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
      await this.pool.execute('DELETE FROM activity_logs');
    } catch (err) {
      console.log('Activity logs table may not exist');
    }
    try {
      await this.pool.execute('DELETE FROM users');
    } catch (err) {
      console.log('Users table may not exist');
    }
  }

  static async createTestUser(overrides = {}) {
    const defaultUser = {
      email: `user${Math.floor(Math.random() * 1000)}@test.com`,
      password: await bcrypt.hash('password123', 10),
      name: 'Test User',
      role: 'user'
    };

    const user = { ...defaultUser, ...overrides };
    
    const [result] = await this.pool.execute(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      [user.email, user.password, user.name, user.role]
    );

    return { id: result.insertId, ...user };
  }

  static async createTestAdmin() {
    return this.createTestUser({
      email: 'admin@test.com',
      role: 'admin',
      name: 'Admin User'
    });
  }

  static async createTestActivity(userId, overrides = {}) {
    const defaultActivity = {
      user_id: userId,
      action_type: 'TEST_ACTION',
      description: 'Test activity description',
      metadata: JSON.stringify({ test: true })
    };

    const activity = { ...defaultActivity, ...overrides };
    
    try {
      const [result] = await this.pool.execute(
        'INSERT INTO activity_logs (user_id, action_type, description, metadata) VALUES (?, ?, ?, ?)',
        [activity.user_id, activity.action_type, activity.description, activity.metadata]
      );
      return { id: result.insertId, ...activity };
    } catch (err) {
      console.log('Activity table may not exist:', err.message);
      return null;
    }
  }
}

module.exports = TestDbHelper;