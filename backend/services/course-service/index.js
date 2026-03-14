const express = require('express');
const cors = require('cors');
const coursesRouter = require('./routes/courses');

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

// Routes
app.use('/', coursesRouter);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`âœ… Course Service running on port ${PORT}`);
  console.log(`í³š Available endpoints:`);
  console.log(`   GET  /health`);
  console.log(`   GET  /api/courses`);
  console.log(`   GET  /api/courses/:id`);
});
