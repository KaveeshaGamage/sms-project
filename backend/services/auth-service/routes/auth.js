// backend/services/auth-service/routes/auth.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../db.config');
const axios = require('axios');
const { sendResetEmail } = require('../config/email.config');

// History service URL
const HISTORY_SERVICE_URL = process.env.HISTORY_SERVICE_URL || 'http://history-service:5004/api/history';

// Helper function for authenticated logs
async function sendToHistoryAudit(req, action, description, metadata = {}) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    let userId = null;
    let userEmail = 'system';
    
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.id;
        userEmail = decoded.email;
      } catch (err) {}
    } else if (req.user) {
      userId = req.user.id;
      userEmail = req.user.email;
    }

    const logData = {
      userId: userId,
      user: userEmail,
      action,
      description,
      type: metadata.type || 'auth',
      status: metadata.status || 'success',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      resourceId: metadata.resourceId || userId,
      resourceType: metadata.resourceType || 'user',
      metadata: { ...metadata, timestamp: new Date().toISOString() }
    };

    axios.post(`${HISTORY_SERVICE_URL}/activities`, logData, {
      headers: { 
        'Authorization': token ? `Bearer ${token}` : undefined,
        'Content-Type': 'application/json' 
      },
      timeout: 5000
    }).catch(err => console.log(`❌ Failed to send ${action}:`, err.message));

  } catch (error) {
    console.log('Error in sendToHistoryAudit:', error.message);
  }
}

// Special function for login logs (no auth required)
async function sendLoginLog(req, action, description, user, success = true) {
  try {
    const logData = {
      userId: user?.id || null,
      user: user?.email || req.body?.email || 'unknown',
      action,
      description,
      type: 'auth',
      status: success ? 'success' : 'error',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      resourceId: user?.id || null,
      resourceType: 'user',
      metadata: {
        timestamp: new Date().toISOString(),
        email: req.body?.email,
        ...(user && { userName: user.name })
      }
    };

    console.log(`📤 Sending ${action} to history service (no auth)`);
    
    // Send WITHOUT Authorization header
    await axios.post(`${HISTORY_SERVICE_URL}/activities`, logData, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });
    
    console.log(`✅ ${action} sent to history`);
  } catch (error) {
    console.log(`❌ Failed to send ${action}:`, error.message);
  }
}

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
      // Log failed login (no auth needed)
      await sendLoginLog(req, 'LOGIN_FAILED', `Failed login attempt for ${email}`, null, false);
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Validate password
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      // Log failed login (no auth needed)
      await sendLoginLog(req, 'LOGIN_FAILED', `Failed login attempt for ${email}`, user, false);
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

    // Log successful login (no auth needed)
    await sendLoginLog(req, 'LOGIN_SUCCESS', `User ${user.email} logged in successfully`, user, true);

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
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// Forgot Password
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

    const [users] = await pool.execute(
      'SELECT id, email, name FROM users WHERE email = ?',
      [email]
    );

    if (users.length > 0) {
      const user = users[0];
      
      const resetToken = jwt.sign(
        { 
          id: user.id, 
          email: user.email, 
          purpose: 'password-reset' 
        },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const resetLink = `http://localhost:5173/reset-password?token=${resetToken}`;
      
      try {
        await sendResetEmail(email, resetLink, user.name);
        console.log('✅ Password reset email sent');
      } catch (emailError) {
        console.error('❌ Error sending email:', emailError);
      }

      await sendToHistoryAudit(req, 'PASSWORD_RESET_REQUESTED', 
        `Password reset requested for ${email}`, {
        type: 'auth',
        userId: user.id,
        userEmail: user.email,
        resourceId: user.id,
        resourceType: 'user'
      });

    } else {
      await sendToHistoryAudit(req, 'PASSWORD_RESET_ATTEMPT', 
        `Password reset attempted for non-existent email: ${email}`, {
        type: 'auth',
        status: 'warning'
      });
    }

    res.json({
      success: true,
      message: 'If an account exists with this email, you will receive password reset instructions'
    });

  } catch (error) {
    console.error('❌ Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token and new password are required'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }
    
    if (decoded.purpose !== 'password-reset') {
      return res.status(400).json({
        success: false,
        message: 'Invalid reset token'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, decoded.id]
    );

    await sendToHistoryAudit(req, 'PASSWORD_RESET_COMPLETED', 
      `Password reset completed for user ID: ${decoded.id}`, {
      type: 'auth',
      userId: decoded.id,
      userEmail: decoded.email,
      resourceId: decoded.id,
      resourceType: 'user'
    });

    res.json({
      success: true,
      message: 'Password reset successfully'
    });

  } catch (error) {
    console.error('Reset password error:', error);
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
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

// ==================== PROTECTED ROUTES (Auth Required) ====================

// Logout - improved version with timeout
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    
    // Fire and forget - don't await to avoid delaying response
    sendToHistoryAudit(req, 'LOGOUT', `User ${user.email} logged out`, {
      type: 'auth',
      userId: user.id,
      userEmail: user.email,
      resourceId: user.id,
      resourceType: 'user',
      metadata: {
        logoutTime: new Date().toISOString()
      }
    }).catch(err => console.log('Background logout log failed:', err.message));
    
    // Send response immediately
    res.json({ 
      success: true, 
      message: 'Logged out successfully' 
    });
  } catch (error) {
    // Even on error, consider logout successful from client perspective
    res.json({ 
      success: true, 
      message: 'Logged out successfully' 
    });
  }
});


// Change password
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user;

    const [users] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [user.id]
    );

    const userData = users[0];
    if (!userData) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const isValid = await bcrypt.compare(currentPassword, userData.password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, user.id]
    );

    await sendToHistoryAudit(req, 'PASSWORD_CHANGED', `User ${user.email} changed password`, {
      type: 'auth',
      userId: user.id,
      userEmail: user.email,
      resourceId: user.id,
      resourceType: 'user'
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// ==================== MIDDLEWARE ====================

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access token required' 
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        success: false, 
        message: 'Invalid or expired token' 
      });
    }
    req.user = user;
    next();
  });
}

function isAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ 
      success: false, 
      message: 'Admin access required' 
    });
  }
}

module.exports = router;