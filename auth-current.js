// backend/services/auth-service/routes/auth.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../db.config');
const auditLogger = require('../utils/auditLogger');
const { sendResetEmail } = require('../config/email.config');

// ==================== PUBLIC ROUTES (No Auth Required) ====================

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    console.log('Login attempt for:', email);

    // Find user by email
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    const user = users[0];
    
    if (!user) {
      // Log failed login - user not found
      await auditLogger.logLogin(req, null, false);
      
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Validate password
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      // Log failed login - invalid password
      await auditLogger.logLogin(req, user, false);
      
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    console.log('User found:', { id: user.id, email: user.email, role: user.role });

    // Generate JWT token with role
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        name: user.name,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: rememberMe ? '30d' : '7d' }
    );

    // Log successful login
    await auditLogger.logLogin(req, user, true);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    await auditLogger.logError(req, error, { action: 'login' });
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Forgot Password - Request reset link
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    console.log('Password reset requested for:', email);

    // Check if user exists
    const [users] = await pool.execute(
      'SELECT id, email, name FROM users WHERE email = ?',
      [email]
    );

    if (users.length > 0) {
      const user = users[0];
      
      // Generate reset token (short-lived)
      const resetToken = jwt.sign(
        { 
          id: user.id, 
          email: user.email, 
          purpose: 'password-reset' 
        },
        process.env.JWT_SECRET,
        { expiresIn: '1h' } // Token expires in 1 hour
      );

      // Create reset link (use your frontend port)
      const resetLink = `http://localhost:5173/reset-password?token=${resetToken}`;
      
      // ===== DEBUG LOGS TO VERIFY FUNCTION IS CALLED =====
      console.log('🔍🔍🔍 ABOUT TO CALL sendResetEmail 🔍🔍🔍');
      console.log('   Email:', email);
      console.log('   Reset Link:', resetLink);
      console.log('   User Name:', user.name);
      console.log('   Function exists:', typeof sendResetEmail === 'function' ? 'YES' : 'NO');
      // ===================================================
      
      try {
        // Send email - ACTUALLY CALL THE FUNCTION
        console.log('📧 Attempting to send email...');
        await sendResetEmail(email, resetLink, user.name, false);
        console.log('✅✅✅ sendResetEmail completed successfully ✅✅✅');
      } catch (emailError) {
        console.error('❌❌❌ ERROR in sendResetEmail:', emailError);
        console.error('   Error details:', {
          message: emailError.message,
          code: emailError.code,
          response: emailError.response
        });
      }

      // Log password reset request
      await auditLogger.log(req, 'PASSWORD_RESET_REQUEST', `Password reset requested for ${email}`, {
        type: 'auth',
        metadata: { userId: user.id }
      });

    } else {
      // Log attempt for non-existent email
      await auditLogger.log(req, 'PASSWORD_RESET_ATTEMPT', `Password reset attempted for non-existent email: ${email}`, {
        type: 'auth'
      });
    }

    // Always return success to prevent email enumeration
    res.json({
      success: true,
      message: 'If an account exists with this email, you will receive password reset instructions'
    });

  } catch (error) {
    console.error('❌ Forgot password error:', error);
    await auditLogger.logError(req, error, { action: 'forgot-password' });
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Reset Password - Complete password reset with token
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token and new password are required'
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }
    
    // Check if token is for password reset
    if (decoded.purpose !== 'password-reset') {
      return res.status(400).json({
        success: false,
        message: 'Invalid reset token'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, decoded.id]
    );

    // Log password reset
    await auditLogger.logUpdate(req, 'user', decoded.id, {
      action: 'password_reset'
    });

    res.json({
      success: true,
      message: 'Password reset successfully'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    await auditLogger.logError(req, error, { action: 'reset-password' });
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Verify token
router.post('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get fresh user data
    const [users] = await pool.execute(
      'SELECT id, email, name, role FROM users WHERE id = ?',
      [decoded.id]
    );
    
    const user = users[0];
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });

  } catch (error) {
    // Log failed token verification
    await auditLogger.log(req, 'VERIFY_FAILED', 'Token verification failed', {
      type: 'auth',
      metadata: { error: error.message }
    });
    
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

// ==================== PROTECTED ROUTES (Auth Required) ====================

// Logout
router.post('/logout', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // Don't await - fire and forget
        auditLogger.logLogout(req, decoded);
      } catch (tokenError) {
        // Token might be expired, try to decode without verification
        try {
          const decoded = jwt.decode(token);
          if (decoded) {
            auditLogger.logLogout(req, decoded);
          }
        } catch (decodeError) {
          // Ignore - can't log logout without user info
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    // Still return success even if logging fails
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  }
});

// Change password - requires authentication
router.post('/change-password', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [decoded.id]
    );

    const user = users[0];
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, decoded.id]
    );

    // Log password change
    await auditLogger.logUpdate(req, 'user', decoded.id, {
      action: 'password_change',
      field: 'password'
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Password change error:', error);
    await auditLogger.logError(req, error, { action: 'change-password' });
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Register (admin only - should be in admin routes)
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, role = 'user' } = req.body;

    // Check if user exists
    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const [result] = await pool.execute(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      [email, hashedPassword, name, role]
    );

    // Log user creation
    await auditLogger.logCreate(req, 'user', result.insertId, {
      email,
      name,
      role
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { id: result.insertId }
    });

  } catch (error) {
    console.error('Registration error:', error);
    await auditLogger.logError(req, error, { action: 'register' });
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;// Add this to your auth service routes (probably in auth.js or admin.js)
router.get('/admin/activities', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    
    const [activities] = await pool.execute(
      'SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT ?',
      [limit]
    );
    
    res.json({
      success: true,
      activities: activities
    });
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch activities',
      error: error.message
    });
  }
});
