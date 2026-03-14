const pool = require('../db.config');
const bcrypt = require('bcryptjs');

class User {
  static async findByEmail(email) {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await pool.execute(
      'SELECT id, email, name, role, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  static async validatePassword(password, hash) {
    return bcrypt.compare(password, hash);
  }

  static async create(userData) {
    const { email, password, name, role = 'admin' } = userData;
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const [result] = await pool.execute(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      [email, hashedPassword, name, role]
    );
    
    return result.insertId;
  }

  static async logActivity(userId, actionType, description, link = '#') {
    const [result] = await pool.execute(
      'INSERT INTO activity_logs (user_id, action_type, description, link) VALUES (?, ?, ?, ?)',
      [userId, actionType, description, link]
    );
    return result.insertId;
  }

  static async getRecentActivities(limit = 5) {
    const [rows] = await pool.execute(
      `SELECT 
        al.*,
        u.name as user_name
      FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT ?`,
      [limit]
    );
    return rows;
  }
}

module.exports = User;