// backend/api-gateway/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 5000;

// Service URLs from environment variables
const AUTH_SERVICE = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const STUDENT_SERVICE = process.env.STUDENT_SERVICE_URL || 'http://localhost:5002';
const COURSE_SERVICE = process.env.COURSE_SERVICE_URL || 'http://localhost:5003';
const HISTORY_SERVICE = process.env.HISTORY_SERVICE_URL || 'http://localhost:5004';

// CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));

app.use(express.json());

// Debug middleware - log all requests
app.use((req, res, next) => {
  console.log(`🌐 Gateway received: ${req.method} ${req.url}`);
  next();
});

// ==================== PUBLIC HEALTH CHECK ====================
app.get('/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'OK', 
    gateway: 'running', 
    timestamp: new Date(),
    services: {
      auth: AUTH_SERVICE,
      students: STUDENT_SERVICE,
      courses: COURSE_SERVICE,
      history: HISTORY_SERVICE
    }
  });
});

// ==================== TEST ROUTES ====================
app.get('/api/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'API Gateway is working',
    services: {
      auth: AUTH_SERVICE,
      students: STUDENT_SERVICE,
      courses: COURSE_SERVICE,
      history: HISTORY_SERVICE
    }
  });
});

// Test history connection
app.get('/api/test-history', async (req, res) => {
  try {
    const response = await axios.get(`${HISTORY_SERVICE}/health`, {
      timeout: 5000
    });
    res.json({
      success: true,
      gateway: 'working',
      history: response.data
    });
  } catch (err) {
    res.json({
      success: false,
      gateway: 'working',
      history: 'failed',
      error: err.message,
      service: HISTORY_SERVICE
    });
  }
});

// ==================== PUBLIC AUTH ROUTES (No Auth Required) ====================

// Login
app.post('/api/auth/login', async (req, res) => {
  console.log('\n=== LOGIN REQUEST ===');
  console.log('Email:', req.body.email);
  console.log('Proxying to:', `${AUTH_SERVICE}/api/auth/login`);
  
  try {
    const response = await axios.post(`${AUTH_SERVICE}/api/auth/login`, {
      email: req.body.email,
      password: req.body.password,
      rememberMe: req.body.rememberMe || false
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });
    
    console.log('✅ Login successful');
    res.status(response.status).json(response.data);
  } catch (error) {
    console.log('❌ Login error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({ 
        success: false, 
        message: `Authentication service unavailable (${AUTH_SERVICE})` 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Gateway error: ' + error.message 
      });
    }
  }
});

// Forgot Password
app.post('/api/auth/forgot-password', async (req, res) => {
  console.log('\n=== FORGOT PASSWORD REQUEST ===');
  console.log('Email:', req.body.email);
  console.log('Proxying to:', `${AUTH_SERVICE}/api/auth/forgot-password`);
  
  try {
    const response = await axios.post(`${AUTH_SERVICE}/api/auth/forgot-password`, {
      email: req.body.email
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });
    
    console.log('✅ Forgot password request successful');
    res.status(response.status).json(response.data);
  } catch (error) {
    console.log('❌ Forgot password error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Gateway error: ' + error.message 
      });
    }
  }
});

// Reset Password
app.post('/api/auth/reset-password', async (req, res) => {
  console.log('\n=== RESET PASSWORD REQUEST ===');
  console.log('Proxying to:', `${AUTH_SERVICE}/api/auth/reset-password`);
  
  try {
    const response = await axios.post(`${AUTH_SERVICE}/api/auth/reset-password`, {
      token: req.body.token,
      newPassword: req.body.newPassword
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });
    
    console.log('✅ Reset password successful');
    res.status(response.status).json(response.data);
  } catch (error) {
    console.log('❌ Reset password error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Gateway error: ' + error.message 
      });
    }
  }
});

// Verify Token
app.post('/api/auth/verify', async (req, res) => {
  console.log('\n=== VERIFY TOKEN REQUEST ===');
  console.log('Proxying to:', `${AUTH_SERVICE}/api/auth/verify`);
  
  try {
    const response = await axios.post(`${AUTH_SERVICE}/api/auth/verify`, {}, {
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || ''
      },
      timeout: 5000
    });
    
    console.log('✅ Token verification successful');
    res.status(response.status).json(response.data);
  } catch (error) {
    console.log('❌ Token verification error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Gateway error: ' + error.message 
      });
    }
  }
});

// ==================== PROXY MIDDLEWARE ====================
const proxyTo = (serviceUrl, serviceName, requiresAuth = true) => {
  return async (req, res) => {
    try {
      // Use originalUrl which preserves the full path including /api/prefix
      const fullPath = req.originalUrl;
      const url = `${serviceUrl}${fullPath}`;
      console.log(`🔄 Proxying ${req.method} ${fullPath} to ${serviceName} (${serviceUrl})`);
      
      // Check authorization for protected routes
      if (requiresAuth) {
        if (!req.headers.authorization) {
          return res.status(401).json({ 
            success: false, 
            message: 'No token provided' 
          });
        }
      }

      // Prepare request config
      const config = {
        method: req.method,
        url: url,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': req.headers.authorization || ''
        },
        timeout: 10000
      };

      // Add data for non-GET requests
      if (req.method !== 'GET') {
        config.data = req.body;
      }

      // Add query params for GET requests
      if (req.method === 'GET' && Object.keys(req.query).length > 0) {
        config.params = req.query;
      }

      const response = await axios(config);
      
      console.log(`✅ ${serviceName} responded with status: ${response.status}`);
      res.status(response.status).json(response.data);
    } catch (error) {
      console.log(`❌ Proxy error for ${serviceName}:`, error.message);
      
      if (error.response) {
        console.log(`   Status: ${error.response.status}`);
        res.status(error.response.status).json(error.response.data);
      } else if (error.code === 'ECONNREFUSED') {
        console.log(`   Service unavailable at ${serviceUrl}`);
        res.status(503).json({ 
          success: false, 
          message: `${serviceName} service unavailable at ${serviceUrl}` 
        });
      } else if (error.code === 'ECONNABORTED') {
        res.status(504).json({ 
          success: false, 
          message: `${serviceName} service timeout` 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: `Gateway error: ${error.message}` 
        });
      }
    }
  };
};

// ==================== ROUTE CONFIGURATION ====================

// Auth routes - public routes are handled above, protected routes go through proxy
app.use('/api/auth', (req, res) => {
  // Skip public routes that are already handled
  if (req.path === '/login' || 
      req.path === '/forgot-password' || 
      req.path === '/reset-password' || 
      req.path === '/verify') {
    return res.status(404).json({ 
      success: false, 
      message: 'Route not found - use the specific endpoints' 
    });
  }
  // Other auth routes (like logout, change-password, register) go through proxy
  proxyTo(AUTH_SERVICE, 'Auth', true)(req, res);
});

// Admin routes
app.use('/api/admin', (req, res) => {
  proxyTo(AUTH_SERVICE, 'Auth', true)(req, res);
});

// Student service routes
app.use('/api/students', (req, res) => {
  proxyTo(STUDENT_SERVICE, 'Student', true)(req, res);
});

// Course service routes
app.use('/api/courses', (req, res) => {
  proxyTo(COURSE_SERVICE, 'Course', true)(req, res);
});

// History service routes
app.use('/api/history', (req, res) => {
  proxyTo(HISTORY_SERVICE, 'History', true)(req, res);
});

app.use('/api/course-history', (req, res) => {
  proxyTo(HISTORY_SERVICE, 'History', true)(req, res);
});

// ==================== 404 HANDLER ====================
app.use((req, res) => {
  console.log(`❌ 404 - Not Found: ${req.method} ${req.path}`);
  res.status(404).json({ 
    success: false, 
    message: `Cannot ${req.method} ${req.path}` 
  });
});

// ==================== ERROR HANDLER ====================
app.use((err, req, res, next) => {
  console.error('❌ Gateway error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Internal gateway error' 
  });
});

// ==================== START SERVER ====================
app.listen(PORT, () => {
  console.log('\n✅✅✅ API GATEWAY STARTED SUCCESSFULLY ✅✅✅');
  console.log('=' .repeat(60));
  console.log(`📡 PORT: ${PORT}`);
  console.log('=' .repeat(60));
  
  console.log('\n🔧 SERVICE URLs:');
  console.log(`   Auth:     ${AUTH_SERVICE}`);
  console.log(`   Students: ${STUDENT_SERVICE}`);
  console.log(`   Courses:  ${COURSE_SERVICE}`);
  console.log(`   History:  ${HISTORY_SERVICE}`);
  
  console.log('\n📌 AVAILABLE ENDPOINTS:');
  console.log('\n   🔓 Public Endpoints (No Auth):');
  console.log(`   GET   /health                    - Gateway health check`);
  console.log(`   GET   /api/test                   - Gateway test`);
  console.log(`   GET   /api/test-history           - Test history service`);
  console.log(`   POST  /api/auth/login             - User login`);
  console.log(`   POST  /api/auth/forgot-password   - Request password reset`);
  console.log(`   POST  /api/auth/reset-password    - Reset password with token`);
  console.log(`   POST  /api/auth/verify            - Verify JWT token`);
  
  console.log('\n   🔒 Protected Endpoints (Auth Required):');
  console.log(`   POST  /api/auth/logout            - User logout`);
  console.log(`   POST  /api/auth/change-password   - Change password`);
  console.log(`   POST  /api/auth/register          - Register new user (admin)`);
  console.log(`   *     /api/admin/*                 - Admin routes`);
  console.log(`   *     /api/students/*              - Student service`);
  console.log(`   *     /api/courses/*               - Course service`);
  console.log(`   *     /api/history/*               - History service`);
  console.log(`   *     /api/course-history/*        - History service (alt)`);
  
  console.log('\n🔗 FULL ENDPOINT EXAMPLES:');
  console.log(`   http://localhost:${PORT}/health`);
  console.log(`   http://localhost:${PORT}/api/test`);
  console.log(`   http://localhost:${PORT}/api/test-history`);
  console.log(`   http://localhost:${PORT}/api/auth/login`);
  console.log(`   http://localhost:${PORT}/api/auth/forgot-password`);
  console.log(`   http://localhost:${PORT}/api/auth/reset-password`);
  console.log(`   http://localhost:${PORT}/api/auth/verify`);
  console.log(`   http://localhost:${PORT}/api/auth/logout`);
  console.log(`   http://localhost:${PORT}/api/auth/change-password`);
  console.log(`   http://localhost:${PORT}/api/admin/users`);
  console.log(`   http://localhost:${PORT}/api/students`);
  console.log(`   http://localhost:${PORT}/api/courses`);
  console.log(`   http://localhost:${PORT}/api/history/activities`);
  
  console.log('\n✅ Gateway is ready to handle requests!\n');
});