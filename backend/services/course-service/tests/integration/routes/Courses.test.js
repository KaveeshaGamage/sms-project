const request = require('supertest');
const app = require('../../../server');
const pool = require('../../../db.config');
const jwt = require('jsonwebtoken');

jest.mock('../../../db.config');
jest.mock('jsonwebtoken');

describe('Course Routes', () => {
  let adminToken, userToken;

  beforeEach(() => {
    jest.clearAllMocks();
    adminToken = 'admin-token';
    userToken = 'user-token';
    
    jwt.verify.mockImplementation((token, secret, callback) => {
      if (token === 'admin-token') {
        callback(null, { id: 1, role: 'admin', email: 'admin@test.com' });
      } else {
        callback(null, { id: 2, role: 'user', email: 'user@test.com' });
      }
    });
  });

  describe('GET /api/courses', () => {
    it('should return all courses for authenticated user', async () => {
      const mockCourses = [
        { id: 1, code: 'CS101', name: 'Programming' },
        { id: 2, code: 'CS201', name: 'Data Structures' }
      ];
      pool.execute.mockResolvedValue([mockCourses]);

      const response = await request(app)
        .get('/api/courses')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.courses).toHaveLength(2);
    });

    it('should return 401 without token', async () => {
      const response = await request(app)
        .get('/api/courses');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/courses/:id', () => {
    it('should return course by id', async () => {
      const mockCourse = { id: 1, code: 'CS101', name: 'Programming' };
      pool.execute.mockResolvedValue([[mockCourse]]);

      const response = await request(app)
        .get('/api/courses/1')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.course).toEqual(mockCourse);
    });

    it('should return 404 if not found', async () => {
      pool.execute.mockResolvedValue([[]]);

      const response = await request(app)
        .get('/api/courses/999')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/courses', () => {
    it('should create course for admin', async () => {
      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'CS301',
          name: 'Algorithms',
          credits: 3,
          department: 'CS'
        });

      expect(response.status).toBe(201);
    });

    it('should return 403 for non-admin', async () => {
      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ code: 'CS301', name: 'Algorithms' });

      expect(response.status).toBe(403);
    });
  });

  describe('PUT /api/courses/:id', () => {
    it('should update course for admin', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const response = await request(app)
        .put('/api/courses/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name' });

      expect(response.status).toBe(200);
    });
  });

  describe('DELETE /api/courses/:id', () => {
    it('should delete course for admin', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const response = await request(app)
        .delete('/api/courses/1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/courses/search', () => {
    it('should search courses', async () => {
      pool.execute.mockResolvedValue([[{ id: 1, name: 'Programming' }]]);

      const response = await request(app)
        .get('/api/courses/search?q=programming')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
    });
  });
});