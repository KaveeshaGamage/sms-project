const Course = require('../../../models/Course');
const pool = require('../../../db.config');

jest.mock('../../../db.config', () => ({
  execute: jest.fn(),
  query: jest.fn()
}));

describe('Course Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllCourses', () => {
    it('should return all courses', async () => {
      const mockCourses = [
        { id: 1, code: 'CS101', name: 'Programming', credits: 3 },
        { id: 2, code: 'CS201', name: 'Data Structures', credits: 3 }
      ];

      pool.execute.mockResolvedValue([mockCourses]);

      const result = await Course.getAllCourses();

      expect(result).toEqual(mockCourses);
      expect(result.length).toBe(2);
    });
  });

  describe('getCourseById', () => {
    it('should return course when id exists', async () => {
      const mockCourse = { id: 1, code: 'CS101', name: 'Programming' };
      pool.execute.mockResolvedValue([[mockCourse]]);

      const result = await Course.getCourseById(1);

      expect(result).toEqual(mockCourse);
    });

    it('should return null when course not found', async () => {
      pool.execute.mockResolvedValue([[]]);

      const result = await Course.getCourseById(999);

      expect(result).toBeNull();
    });
  });

  describe('getCourseByCode', () => {
    it('should return course by code', async () => {
      const mockCourse = { id: 1, code: 'CS101', name: 'Programming' };
      pool.execute.mockResolvedValue([[mockCourse]]);

      const result = await Course.getCourseByCode('CS101');

      expect(result).toEqual(mockCourse);
    });
  });

  describe('createCourse', () => {
    it('should create new course', async () => {
      const courseData = {
        code: 'CS301',
        name: 'Algorithms',
        credits: 3,
        department: 'CS'
      };

      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const result = await Course.createCourse(courseData);

      expect(result).toBe(5);
    });
  });

  describe('updateCourse', () => {
    it('should update course', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await Course.updateCourse(1, { name: 'New Name' });

      expect(result).toBe(true);
    });
  });

  describe('deleteCourse', () => {
    it('should delete course', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await Course.deleteCourse(1);

      expect(result).toBe(true);
    });
  });

  describe('getCoursesByDepartment', () => {
    it('should return courses by department', async () => {
      const mockCourses = [{ id: 1, code: 'CS101', department: 'CS' }];
      pool.execute.mockResolvedValue([mockCourses]);

      const result = await Course.getCoursesByDepartment('CS');

      expect(result).toEqual(mockCourses);
    });
  });

  describe('searchCourses', () => {
    it('should search courses', async () => {
      const mockCourses = [{ id: 1, name: 'Programming', code: 'CS101' }];
      pool.execute.mockResolvedValue([mockCourses]);

      const result = await Course.searchCourses('programming');

      expect(result).toEqual(mockCourses);
    });
  });
});