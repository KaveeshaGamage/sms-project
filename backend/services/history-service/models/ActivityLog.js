// backend/services/history-service/models/ActivityLog.js
const pool = require('../db.config');

class ActivityLog {
  /**
   * Create a new activity log entry
   */
  static async create(data) {
    try {
      const {
        userId, user, action, description, type = 'system',
        status = 'success', ipAddress, userAgent, resourceId,
        resourceType, metadata = {}
      } = data;

      // Validate required fields
      if (!action) throw new Error('Action is required');
      if (!description) throw new Error('Description is required');

      const queryData = [
        userId || null,
        user || null,
        action,
        description,
        type,
        status,
        ipAddress || null,
        userAgent || null,
        resourceId || null,
        resourceType || null,
        metadata ? JSON.stringify(metadata) : '{}'
      ];

      // Check for undefined values
      if (queryData.some(value => value === undefined)) {
        console.error('❌ Found undefined value in query data:', queryData);
        throw new Error('Cannot insert undefined values into database');
      }

      const [result] = await pool.execute(
        `INSERT INTO activity_logs (
          user_id, user, action, description, type, status,
          ip_address, user_agent, resource_id, resource_type, metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        queryData
      );

      return result.insertId;
    } catch (error) {
      console.error('❌ Error creating activity log:', error);
      throw error;
    }
  }

  /**
   * Find all activity logs with filters and pagination
   */
  static async findAll(filters = {}) {
    try {
      const {
        userId, action, type, status, startDate, endDate, search,
        page = 1, limit = 100, sortBy = 'timestamp', sortOrder = 'DESC'
      } = filters;

      // Build the WHERE clause
      const whereConditions = [];
      const params = [];

      if (userId) {
        whereConditions.push('user_id = ?');
        params.push(userId);
      }

      if (action) {
        whereConditions.push('action = ?');
        params.push(action);
      }

      if (type) {
        whereConditions.push('type = ?');
        params.push(type);
      }

      if (status) {
        whereConditions.push('status = ?');
        params.push(status);
      }

      if (startDate) {
        whereConditions.push('timestamp >= ?');
        params.push(new Date(startDate));
      }

      if (endDate) {
        whereConditions.push('timestamp <= ?');
        params.push(new Date(endDate));
      }

      if (search) {
        whereConditions.push(`(
          description LIKE ? OR 
          user LIKE ? OR 
          action LIKE ? OR
          type LIKE ?
        )`);
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm);
      }

      const whereClause = whereConditions.length > 0 
        ? 'WHERE ' + whereConditions.join(' AND ') 
        : '';

      // Get total count for pagination
      const countQuery = `SELECT COUNT(*) as total FROM activity_logs ${whereClause}`;
      const [countResult] = await pool.execute(countQuery, params);
      const total = countResult[0].total;

      // Parse and validate pagination
      const pageNum = parseInt(page) || 1;
      const limitNum = parseInt(limit) || 100;
      const safeLimit = Math.min(Math.max(1, limitNum), 1000);
      const safeOffset = Math.max(0, (pageNum - 1) * safeLimit);

      // Validate sort column
      const validSortColumns = ['timestamp', 'action', 'user', 'type', 'status'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'timestamp';
      const sortDirection = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      // Main query with pagination
      const query = `
        SELECT * FROM activity_logs 
        ${whereClause} 
        ORDER BY ${sortColumn} ${sortDirection} 
        LIMIT ${safeLimit} OFFSET ${safeOffset}
      `;

      console.log('📊 Executing query:', {
        whereClause: whereClause || 'none',
        params: params,
        limit: safeLimit,
        offset: safeOffset
      });

      const [rows] = await pool.execute(query, params);

      return {
        activities: rows,
        pagination: {
          total,
          page: pageNum,
          limit: safeLimit,
          pages: Math.ceil(total / safeLimit)
        }
      };
    } catch (error) {
      console.error('❌ Error finding activity logs:', error);
      console.error('SQL:', error.sql);
      console.error('SQL Message:', error.sqlMessage);
      throw error;
    }
  }

  /**
   * Find activity log by ID
   */
  static async findById(id) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM activity_logs WHERE id = ?',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('❌ Error finding activity log by ID:', error);
      throw error;
    }
  }

  /**
   * Get statistics for activity logs
   */
  static async getStatistics() {
    try {
      const now = new Date();
      const today = new Date(now.setHours(0, 0, 0, 0)).toISOString().split('T')[0];
      const weekAgo = new Date(now.setDate(now.getDate() - 7)).toISOString().split('T')[0];
      const monthAgo = new Date(now.setMonth(now.getMonth() - 1)).toISOString().split('T')[0];

      // Overview statistics
      const [stats] = await pool.execute(`
        SELECT 
          (SELECT COUNT(*) FROM activity_logs) as total,
          (SELECT COUNT(*) FROM activity_logs WHERE DATE(timestamp) >= ?) as today,
          (SELECT COUNT(*) FROM activity_logs WHERE DATE(timestamp) >= ?) as thisWeek,
          (SELECT COUNT(*) FROM activity_logs WHERE DATE(timestamp) >= ?) as thisMonth
      `, [today, weekAgo, monthAgo]);

      // Action statistics
      const [actionStats] = await pool.execute(`
        SELECT action, COUNT(*) as count
        FROM activity_logs
        GROUP BY action
        ORDER BY count DESC
        LIMIT 10
      `);

      // Type statistics
      const [typeStats] = await pool.execute(`
        SELECT type, COUNT(*) as count
        FROM activity_logs
        GROUP BY type
        ORDER BY count DESC
      `);

      // Status statistics
      const [statusStats] = await pool.execute(`
        SELECT status, COUNT(*) as count
        FROM activity_logs
        GROUP BY status
        ORDER BY count DESC
      `);

      // Daily statistics for last 30 days
      const [dailyStats] = await pool.execute(`
        SELECT 
          DATE(timestamp) as date,
          COUNT(*) as count
        FROM activity_logs
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
      `);

      // User activity statistics
      const [userStats] = await pool.execute(`
        SELECT 
          user,
          COUNT(*) as count
        FROM activity_logs
        WHERE user IS NOT NULL
        GROUP BY user
        ORDER BY count DESC
        LIMIT 10
      `);

      return {
        overview: stats[0] || { total: 0, today: 0, thisWeek: 0, thisMonth: 0 },
        byAction: actionStats,
        byType: typeStats,
        byStatus: statusStats,
        daily: dailyStats,
        topUsers: userStats
      };
    } catch (error) {
      console.error('❌ Error getting statistics:', error);
      throw error;
    }
  }

  /**
   * Get activity logs for a specific user
   */
  static async getUserActivity(userId, limit = 50) {
    try {
      const safeLimit = Math.min(parseInt(limit) || 50, 1000);
      const [rows] = await pool.execute(
        `SELECT * FROM activity_logs 
         WHERE user_id = ? 
         ORDER BY timestamp DESC 
         LIMIT ${safeLimit}`,
        [userId]
      );
      return rows;
    } catch (error) {
      console.error('❌ Error getting user activity:', error);
      throw error;
    }
  }

  /**
   * Get activity logs by resource
   */
  static async getByResource(resourceId, resourceType, limit = 50) {
    try {
      const safeLimit = Math.min(parseInt(limit) || 50, 1000);
      const [rows] = await pool.execute(
        `SELECT * FROM activity_logs 
         WHERE resource_id = ? AND resource_type = ?
         ORDER BY timestamp DESC 
         LIMIT ${safeLimit}`,
        [resourceId, resourceType]
      );
      return rows;
    } catch (error) {
      console.error('❌ Error getting resource activity:', error);
      throw error;
    }
  }

  /**
   * Delete old logs (for cleanup)
   */
  static async deleteOldLogs(days = 90) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      
      const [result] = await pool.execute(
        'DELETE FROM activity_logs WHERE timestamp < ?',
        [cutoffDate]
      );
      
      return result.affectedRows;
    } catch (error) {
      console.error('❌ Error deleting old logs:', error);
      throw error;
    }
  }

  /**
   * Alias for create method
   */
  static async logActivity(activityData) {
    return await this.create(activityData);
  }
}

module.exports = ActivityLog;