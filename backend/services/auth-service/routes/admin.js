// backend/services/auth-service/routes/admin.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../db.config');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const User = require('../models/User');

// ==================== USER MANAGEMENT ROUTES ====================

// Get all users
router.get('/users', authenticateToken, isAdmin, async (req, res) => {
  try {
    console.log('📊 Fetching users from database...');
    
    // Get users with additional fields
    const [users] = await pool.execute(
      'SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC'
    );
    
    console.log(`✅ Found ${users.length} users`);
    res.json({ success: true, users });
  } catch (error) {
    console.error('❌ Error fetching users:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch users',
      error: error.message 
    });
  }
});

// Get single user by ID
router.get('/users/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    // Try using User model first
    let user = await User.findById(req.params.id);
    
    // If User model doesn't have findById, use pool directly
    if (!user) {
      const [rows] = await pool.execute(
        'SELECT id, email, name, role, created_at FROM users WHERE id = ?',
        [req.params.id]
      );
      user = rows[0];
    }
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    res.json({ success: true, user });
  } catch (error) {
    console.error('❌ Error fetching user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch user' 
    });
  }
});

// Register new admin
router.post('/register', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { name, email, password, role = 'admin' } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name, email and password are required' 
      });
    }

    // Check if user already exists - try both methods
    let existingUser = null;
    
    // Try User model first
    if (typeof User.findByEmail === 'function') {
      existingUser = await User.findByEmail(email);
    }
    
    // Fallback to direct query
    if (!existingUser) {
      const [rows] = await pool.execute(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );
      existingUser = rows[0];
    }

    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User with this email already exists' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, role, created_at) VALUES (?, ?, ?, ?, NOW())',
      [name, email, hashedPassword, role]
    );

    // Log activity if User model supports it
    try {
      if (typeof User.logActivity === 'function') {
        await User.logActivity(req.user.id, 'admin', `Created new admin: ${name}`);
      }
    } catch (logError) {
      console.log('Activity logging failed:', logError.message);
    }

    res.json({ 
      success: true, 
      message: 'User registered successfully',
      userId: result.insertId 
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to register user' 
    });
  }
});

// Update user
router.put('/users/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { name, email, role } = req.body;
    const userId = req.params.id;
    
    // Check if trying to update yourself
    if (parseInt(userId) === req.user.id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot update your own account here. Use profile settings.' 
      });
    }
    
    // Check if user exists
    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE id = ?',
      [userId]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Check if email already exists (if email is being updated)
    if (email) {
      const [emailCheck] = await pool.execute(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, userId]
      );
      
      if (emailCheck.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email already in use' 
        });
      }
    }

    // Build update query dynamically
    let updateFields = [];
    let queryParams = [];
    
    if (name) {
      updateFields.push('name = ?');
      queryParams.push(name);
    }
    
    if (email) {
      updateFields.push('email = ?');
      queryParams.push(email);
    }
    
    if (role) {
      updateFields.push('role = ?');
      queryParams.push(role);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No fields to update' 
      });
    }
    
    queryParams.push(userId);
    
    // Update user
    await pool.execute(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
      queryParams
    );
    
    res.json({ 
      success: true, 
      message: 'User updated successfully' 
    });
  } catch (error) {
    console.error('❌ Error updating user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update user' 
    });
  }
});

// Delete user
router.delete('/users/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    
    // Don't allow deleting yourself
    if (parseInt(userId) === req.user.id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete your own account' 
      });
    }

    // Check if user exists
    const [existing] = await pool.execute(
      'SELECT id, name FROM users WHERE id = ?',
      [userId]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Delete user
    const [result] = await pool.execute(
      'DELETE FROM users WHERE id = ?', 
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Log activity
    try {
      if (typeof User.logActivity === 'function') {
        await User.logActivity(req.user.id, 'admin', `Deleted user: ${existing[0].name}`);
      }
    } catch (logError) {
      console.log('Activity logging failed:', logError.message);
    }

    res.json({ 
      success: true, 
      message: 'User deleted successfully' 
    });

  } catch (error) {
    console.error('❌ Delete user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete user' 
    });
  }
});

// ==================== ACTIVITY ROUTES ====================

// Get recent activities
router.get('/activities', authenticateToken, isAdmin, async (req, res) => {
  try {
    console.log('📊 Fetching recent activities...');
    
    const limit = parseInt(req.query.limit) || 10;
    
    let activities = [];
    
    // Try using User model first
    if (typeof User.getRecentActivities === 'function') {
      activities = await User.getRecentActivities(limit);
    } else {
      // Fallback to direct query
      const limitValue = parseInt(limit) || 50; // Default to 50 if invalid

const activities = await pool.query(`
  SELECT 
    al.*,
    u.name as user_name
  FROM activity_logs al
  LEFT JOIN users u ON al.user_id = u.id
  ORDER BY al.created_at DESC
  LIMIT ?
`, [limitValue]);
      activities = rows;
    }
    
    res.json({
      success: true,
      activities
    });
  } catch (error) {
    console.error('❌ Error fetching activities:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch activities'
    });
  }
});

// Log an activity manually
router.post('/activities', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { actionType, description, link } = req.body;
    
    if (!actionType || !description) {
      return res.status(400).json({
        success: false,
        message: 'Action type and description are required'
      });
    }
    
    // Insert activity
    const [result] = await pool.execute(
      'INSERT INTO activity_logs (user_id, action_type, description, link) VALUES (?, ?, ?, ?)',
      [req.user.id, actionType, description, link || '#']
    );
    
    res.json({
      success: true,
      message: 'Activity logged successfully',
      activityId: result.insertId
    });
  } catch (error) {
    console.error('❌ Error logging activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to log activity'
    });
  }
});

module.exports = router;