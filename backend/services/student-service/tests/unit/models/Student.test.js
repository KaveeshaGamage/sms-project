const Student = require('../../../models/Student');
const pool = require('../../../db.config');

jest.mock('../../../db.config', () => ({
  execute: jest.fn(),
  query: jest.fn()
}));

describe('Student Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllStudents', () => {
    it('should return all students', async () => {
      const mockStudents = [
        { id: 1, name: 'John Doe', student_id: 'ST001' },
        { id: 2, name: 'Jane Smith', student_id: 'ST002' }
      ];
      pool.execute.mockResolvedValue([mockStudents]);

      const result = await Student.getAllStudents();

      expect(result).toEqual(mockStudents);
      expect(result.length).toBe(2);
    });
  });

  describe('getStudentById', () => {
    it('should return student by id', async () => {
      const mockStudent = { id: 1, name: 'John Doe', student_id: 'ST001' };
      pool.execute.mockResolvedValue([[mockStudent]]);

      const result = await Student.getStudentById(1);

      expect(result).toEqual(mockStudent);
    });
  });

  describe('getStudentByStudentId', () => {
    it('should return student by student_id', async () => {
      const mockStudent = { id: 1, name: 'John Doe', student_id: 'ST001' };
      pool.execute.mockResolvedValue([[mockStudent]]);

      const result = await Student.getStudentByStudentId('ST001');

      expect(result).toEqual(mockStudent);
    });
  });

  describe('createStudent', () => {
    it('should create new student', async () => {
      const studentData = {
        student_id: 'ST003',
        name: 'Bob Wilson',
        email: 'bob@test.com'
      };
      pool.execute.mockResolvedValue([{ insertId: 3 }]);

      const result = await Student.createStudent(studentData);

      expect(result).toBe(3);
    });
  });

  describe('updateStudent', () => {
    it('should update student', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await Student.updateStudent(1, { name: 'Updated' });

      expect(result).toBe(true);
    });
  });

  describe('deleteStudent', () => {
    it('should delete student', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await Student.deleteStudent(1);

      expect(result).toBe(true);
    });
  });

  describe('searchStudents', () => {
    it('should search students', async () => {
      pool.execute.mockResolvedValue([[{ id: 1, name: 'John' }]]);

      const result = await Student.searchStudents('john');

      expect(result).toBeDefined();
    });
  });
});