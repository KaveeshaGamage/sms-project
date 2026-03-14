const ActivityLog = require('../../../models/ActivityLog');
const pool = require('../../../db.config');

jest.mock('../../../db.config', () => ({
  execute: jest.fn(),
  query: jest.fn()
}));

describe('ActivityLog Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create activity log', async () => {
      const logData = {
        userId: 1,
        user: 'test@test.com',
        action: 'TEST_ACTION',
        description: 'Test description',
        type: 'test',
        status: 'success',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        metadata: { test: true }
      };

      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const result = await ActivityLog.create(logData);

      expect(result).toBe(5);
    });

    it('should throw error if action missing', async () => {
      const logData = {
        description: 'Test'
      };

      await expect(ActivityLog.create(logData)).rejects.toThrow('Action is required');
    });
  });

  describe('findAll', () => {
    it('should return paginated activities', async () => {
      const mockActivities = [
        { id: 1, action: 'TEST1' },
        { id: 2, action: 'TEST2' }
      ];

      pool.execute.mockResolvedValueOnce([[{ total: 2 }]]);
      pool.execute.mockResolvedValueOnce([mockActivities]);

      const result = await ActivityLog.findAll({ page: 1, limit: 10 });

      expect(result.activities).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });
  });

  describe('findById', () => {
    it('should return activity by id', async () => {
      const mockActivity = { id: 1, action: 'TEST' };
      pool.execute.mockResolvedValue([[mockActivity]]);

      const result = await ActivityLog.findById(1);

      expect(result).toEqual(mockActivity);
    });
  });

  describe('getUserActivity', () => {
    it('should return user activities', async () => {
      const mockActivities = [{ id: 1, action: 'TEST' }];
      pool.execute.mockResolvedValue([mockActivities]);

      const result = await ActivityLog.getUserActivity(1, 5);

      expect(result).toEqual(mockActivities);
    });
  });

  describe('getStatistics', () => {
    it('should return statistics', async () => {
      pool.execute.mockResolvedValueOnce([[{ total: 100, today: 5, thisWeek: 20, thisMonth: 50 }]]);
      pool.execute.mockResolvedValueOnce([[]]);
      pool.execute.mockResolvedValueOnce([[]]);
      pool.execute.mockResolvedValueOnce([[]]);
      pool.execute.mockResolvedValueOnce([[]]);
      pool.execute.mockResolvedValueOnce([[]]);

      const result = await ActivityLog.getStatistics();

      expect(result.overview).toBeDefined();
    });
  });
});