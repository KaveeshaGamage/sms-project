// backend/services/history-service/__tests__/helpers/testDb.js
const mysql = require('mysql2/promise');

class TestDbHelper {
  static pool = null;

  static async setup() {
    this.pool = await mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'test_user',
      password: process.env.DB_PASSWORD || 'test_password',
      database: process.env.DB_NAME || 'history_test_db',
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
  }

  static async createTestActivity(overrides = {}) {
    const defaultActivity = {
      user_id: 1,
      user: 'test@test.com',
      action: 'TEST_ACTION',
      description: 'Test activity',
      type: 'test',
      status: 'success',
      ip_address: '127.0.0.1',
      user_agent: 'test-agent',
      resource_id: null,
      resource_type: null,
      metadata: JSON.stringify({ test: true })
    };

    const activity = { ...defaultActivity, ...overrides };
    
    const [result] = await this.pool.execute(
      `INSERT INTO activity_logs 
       (user_id, user, action, description, type, status, ip_address, user_agent, resource_id, resource_type, metadata) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        activity.user_id, activity.user, activity.action, 
        activity.description, activity.type, activity.status,
        activity.ip_address, activity.user_agent, 
        activity.resource_id, activity.resource_type, activity.metadata
      ]
    );

    return { id: result.insertId, ...activity };
  }

  static async createMultipleActivities(count) {
    const activities = [];
    for (let i = 0; i < count; i++) {
      activities.push(await this.createTestActivity({
        action: `TEST_${i}`,
        description: `Test activity ${i}`
      }));
    }
    return activities;
  }
}

module.exports = TestDbHelper;