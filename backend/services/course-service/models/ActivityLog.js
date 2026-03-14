const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql-course-test',
  user: process.env.DB_USER || 'test_user',
  password: process.env.DB_PASSWORD || 'test_password',
  database: process.env.DB_NAME || 'course_test_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const ActivityLog = {
  async create(logData) {
    const { user_id, action_type, description, link } = logData;
    const [result] = await pool.execute(
      'INSERT INTO activity_logs (user_id, action_type, description, link) VALUES (?, ?, ?, ?)',
      [user_id, action_type, description, link]
    );
    return result.insertId;
  },

  async findAll(filters = {}) {
    let query = 'SELECT al.*, u.name as user_name FROM activity_logs al LEFT JOIN users u ON al.user_id = u.id';
    const conditions = [];
    const params = [];

    if (filters.user_id) {
      conditions.push('al.user_id = ?');
      params.push(filters.user_id);
    }

    if (filters.action_type) {
      conditions.push('al.action_type = ?');
      params.push(filters.action_type);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY al.created_at DESC';
    
    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(parseInt(filters.limit));
    }

    const [rows] = await pool.execute(query, params);
    return rows;
  },

  async findByUserId(userId, limit = 50) {
    const [rows] = await pool.execute(
      'SELECT al.*, u.name as user_name FROM activity_logs al LEFT JOIN users u ON al.user_id = u.id WHERE al.user_id = ? ORDER BY al.created_at DESC LIMIT ?',
      [userId, parseInt(limit)]
    );
    return rows;
  },

  async getRecent(limit = 20) {
    const [rows] = await pool.execute(
      'SELECT al.*, u.name as user_name FROM activity_logs al LEFT JOIN users u ON al.user_id = u.id ORDER BY al.created_at DESC LIMIT ?',
      [parseInt(limit)]
    );
    return rows;
  }
};

module.exports = ActivityLog;
