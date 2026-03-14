const request = require('supertest');
const app = require('../../../server');
const pool = require('../../../db.config');
const jwt = require('jsonwebtoken');

jest.mock('../../../db.config');
jest.mock('jsonwebtoken');

describe('ActivityLogs Routes', () => {
  let token;

  beforeEach(() => {
    jest.clearAllMocks();
    token = 'valid-token';
    jwt.verify.mockImplementation((t, secret, callback) => {
      callback(null, { id: 1, email: 'test@test.com' });
    });
  });

  describe('GET /api/history/activities', () => {
    it('should return activities', async () => {
      pool.execute.mockResolvedValueOnce([[{ total: 1 }]]);
      pool.execute.mockResolvedValueOnce([[{ id: 1, action: 'TEST' }]]);

      const response = await request(app)
        .get('/api/history/activities')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should return 401 without token', async () => {
      const response = await request(app)
        .get('/api/history/activities');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/history/activities', () => {
    it('should create activity log', async () => {
      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const response = await request(app)
        .post('/api/history/activities')
        .set('Authorization', `Bearer ${token}`)
        .send({
          action: 'TEST_ACTION',
          description: 'Test description'
        });

      expect(response.status).toBe(200);
      expect(response.body.logId).toBe(5);
    });

    it('should return 400 if action missing', async () => {
      const response = await request(app)
        .post('/api/history/activities')
        .set('Authorization', `Bearer ${token}`)
        .send({ description: 'Test' });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/history/activities/recent', () => {
    it('should return recent activities', async () => {
      pool.execute.mockResolvedValue([[{ id: 1, action: 'TEST' }]]);

      const response = await request(app)
        .get('/api/history/activities/recent?limit=5')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });
  });
});