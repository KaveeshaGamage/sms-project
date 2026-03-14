const Enrollment = require('../../../models/Enrollment');
const pool = require('../../../db.config');

jest.mock('../../../db.config', () => ({
  execute: jest.fn(),
  query: jest.fn()
}));

describe('Enrollment Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getEnrollmentsByStudent', () => {
    it('should return enrollments for student', async () => {
      const mockEnrollments = [
        { id: 1, student_id: 1, course_id: 101, status: 'enrolled' }
      ];
      pool.execute.mockResolvedValue([mockEnrollments]);

      const result = await Enrollment.getEnrollmentsByStudent(1);

      expect(result).toEqual(mockEnrollments);
    });
  });

  describe('enrollStudent', () => {
    it('should enroll student in course', async () => {
      pool.execute.mockResolvedValue([[]]); // no existing
      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const result = await Enrollment.enrollStudent({
        student_id: 1,
        course_id: 101,
        course_name: 'Math'
      });

      expect(result).toBe(5);
    });

    it('should throw error if already enrolled', async () => {
      pool.execute.mockResolvedValue([[{ id: 1 }]]); // exists

      await expect(Enrollment.enrollStudent({
        student_id: 1,
        course_id: 101
      })).rejects.toThrow('already enrolled');
    });
  });

  describe('updateEnrollmentStatus', () => {
    it('should update status', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await Enrollment.updateEnrollmentStatus(1, 'completed', 'A', 95);

      expect(result).toBe(true);
    });
  });

  describe('dropEnrollment', () => {
    it('should drop enrollment', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await Enrollment.dropEnrollment(1);

      expect(result).toBe(true);
    });
  });

  describe('getCourseEnrollments', () => {
    it('should return course enrollments', async () => {
      pool.execute.mockResolvedValue([[{ id: 1, student_id: 1 }]]);

      const result = await Enrollment.getCourseEnrollments(101);

      expect(result).toBeDefined();
    });
  });
});