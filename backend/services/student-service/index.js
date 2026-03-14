// backend/services/student-service/index.js
const express = require('express');
const cors = require('cors');
const studentRoutes = require('./routes/students');

const app = express();
const PORT = process.env.PORT || 5002;

// CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));

app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`📝 Student Service: ${req.method} ${req.url}`);
  next();
});

// Mount routes at /api/students (THIS IS THE KEY FIX)
app.use('/api/students', studentRoutes);

// Also mount at root for testing
app.use('/', studentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'student-service',
    timestamp: new Date(),
    endpoints: {
      students: '/api/students'
    }
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ success: true, message: 'Student service is running' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Cannot ${req.method} ${req.path}` 
  });
});

app.listen(PORT, () => {
  console.log(`\n✅ Student Service running on port ${PORT} (Database: student_db)`);
  console.log(`📚 Available endpoints:`);
  console.log(`   GET  /health`);
  console.log(`   GET  /api/test`);
  console.log(`   GET  /api/students`);
  console.log(`   GET  /api/students/:id`);
  console.log(`   POST /api/students`);
  console.log(`   PUT  /api/students/:id`);
  console.log(`   DELETE /api/students/:id`);
});