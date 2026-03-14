const request = require('supertest');
const app = require('../../../server');
const pool = require('../../../db.config');
const jwt = require('jsonwebtoken');

jest.mock('../../../db.config');
jest.mock('jsonwebtoken');

describe('Enrollment Routes', () => {
  let token;

  beforeEach(() => {
    jest.clearAllMocks();
    token = 'valid-token';
    jwt.verify.mockImplementation((t, secret, callback) => {
      callback(null, { id: 1, role: 'admin', email: 'admin@test.com' });
    });
  });

  describe('GET /api/enrollments/student/:studentId', () => {
    it('should return student enrollments', async () => {
      pool.execute.mockResolvedValue([[{ id: 1, course_id: 101 }]]);

      const response = await request(app)
        .get('/api/enrollments/student/1')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/enrollments', () => {
    it('should enroll student', async () => {
      pool.execute.mockResolvedValueOnce([[]]); // check exists
      pool.execute.mockResolvedValueOnce([{ insertId: 5 }]); // insert

      const response = await request(app)
        .post('/api/enrollments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          student_id: 1,
          course_id: 101,
          course_name: 'Math'
        });

      expect(response.status).toBe(201);
    });
  });

  describe('PUT /api/enrollments/:id/status', () => {
    it('should update enrollment status', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const response = await request(app)
        .put('/api/enrollments/1/status')
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'completed', grade: 'A', score: 95 });

      expect(response.status).toBe(200);
    });
  });
});