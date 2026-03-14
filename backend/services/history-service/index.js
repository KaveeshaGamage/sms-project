// backend/services/history-service/index.js
const express = require('express');
const cors = require('cors');
const pool = require('./db.config');

// Import routes
const historyRoutes = require('./routes/history');
const activityLogRoutes = require('./routes/activityLogs');

const app = express();
const PORT = process.env.PORT || 5004;

// ==================== CORS CONFIGURATION ====================
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5000'],
  credentials: true
}));

// ==================== MIDDLEWARE ====================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📜 History Service: ${req.method} ${req.url}`);
  next();
});

// ==================== MOUNT ROUTES ====================

// ✅ FIXED: Mount activity logs at BOTH paths
app.use('/api/history/activities', activityLogRoutes);           // Original path
app.use('/api/course-history/activities', activityLogRoutes);    // NEW: This was missing!
app.use('/api/activity-logs', activityLogRoutes);                // Alternative path

// Course history routes
app.use('/api/course-history', historyRoutes);                   // Main path
app.use('/api/history', historyRoutes);                          // Alternative path
app.use('/course-history', historyRoutes);                       // Legacy path
app.use('/history', historyRoutes);                              // Legacy path

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'history-service',
    timestamp: new Date(),
    endpoints: {
      activities: '/api/history/activities',
      activities_alt: '/api/course-history/activities',  // Added this
      statistics: '/api/history/activities/statistics',
      course_history: '/api/course-history/student/:id'
    }
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'History Service',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      courseHistory: '/api/course-history',
      activities: '/api/history/activities',
      activities_alt: '/api/course-history/activities',
      health: '/health',
      debug: '/debug/routes'
    }
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'History service is running',
    timestamp: new Date().toISOString()
  });
});

// ==================== DEBUG ROUTES ====================
app.get('/debug/routes', (req, res) => {
  const routes = [];
  
  if (app._router && app._router.stack) {
    app._router.stack.forEach(middleware => {
      if (middleware.route) {
        const methods = Object.keys(middleware.route.methods).join(', ').toUpperCase();
        routes.push({
          method: methods,
          path: middleware.route.path
        });
      } else if (middleware.name === 'router' && middleware.handle.stack) {
        const basePath = middleware.regexp.source
          .replace('\\/?(?=\\/|$)', '')
          .replace(/\\\//g, '/')
          .replace(/\^/g, '')
          .replace(/\?/g, '')
          .replace(/\(\?:\(\[\^\\\/\]\+\?\)\)/g, ':param')
          .replace(/\/i$/, '');
        
        middleware.handle.stack.forEach(handler => {
          if (handler.route) {
            const methods = Object.keys(handler.route.methods).join(', ').toUpperCase();
            routes.push({
              method: methods,
              path: (basePath + handler.route.path).replace(/\/\//g, '/')
            });
          }
        });
      }
    });
  }
  
  res.json({
    success: true,
    totalRoutes: routes.length,
    routes: routes.sort((a, b) => a.path.localeCompare(b.path))
  });
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
  console.log(`❌ History Service 404: ${req.method} ${req.url}`);
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.url}`
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ History Service Error:', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

// ==================== START SERVER ====================
app.listen(PORT, '0.0.0.0', () => {
  console.log('\n' + '=' .repeat(60));
  console.log('✅✅✅ HISTORY SERVICE STARTED SUCCESSFULLY ✅✅✅');
  console.log('=' .repeat(60));
  console.log(`📡 PORT: ${PORT}`);
  console.log(`📚 Database: course_db`);
  console.log('=' .repeat(60));
  
  console.log(`\n📌 ROUTES MOUNTED:\n`);
  
  console.log(`   🔹 AUDIT LOG ROUTES:`);
  console.log(`   ✅ GET|POST  http://localhost:${PORT}/api/history/activities`);
  console.log(`   ✅ GET|POST  http://localhost:${PORT}/api/course-history/activities`);  // Now this works!
  console.log(`   ✅ GET|POST  http://localhost:${PORT}/api/activity-logs`);
  
  console.log(`\n   🔹 COURSE HISTORY ROUTES:`);
  console.log(`   ✅ GET       http://localhost:${PORT}/api/course-history/student/:id`);
  console.log(`   ✅ POST      http://localhost:${PORT}/api/course-history/enrollment`);
  console.log(`   ✅ POST      http://localhost:${PORT}/api/course-history/enrollments/bulk`);
  console.log(`   ✅ PUT       http://localhost:${PORT}/api/course-history/enrollment/:studentId/:courseId`);
  
  console.log(`\n   🔹 DEBUG ROUTES:`);
  console.log(`   ✅ GET       http://localhost:${PORT}/debug/routes`);
  console.log(`   ✅ GET       http://localhost:${PORT}/health`);
  
  console.log('\n' + '=' .repeat(60));
  console.log('✅ History Service is ready to handle requests!\n');
});

module.exports = app;