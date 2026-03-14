// frontend/src/components/StudentTable.jsx
import React from 'react';
import { FaEye, FaEdit, FaTrash } from 'react-icons/fa';
import styles from '../styles/addStudent.module.css';

const StudentTable = ({ students, onView, onEdit, onDelete }) => {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>No</th>
          <th>Student ID</th>
          <th>Name</th>
          <th>Email</th>
          <th>Department</th>
          <th>Semester</th>
          <th>GPA</th>
          <th>Enrollment Year</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {students.map((student, index) => (
          <tr key={student.id}>
            <td>{index + 1}</td>
            <td>
              <span className={styles.studentIdBadge}>
                {student.studentId || 'N/A'}
              </span>
            </td>
            <td>
              <div className={styles.studentName}>
                {student.firstName} {student.lastName}
              </div>
            </td>
            <td>{student.email}</td>
            <td>{student.department || 'N/A'}</td>
            <td>
              {student.semester ? `Semester ${student.semester}` : 'N/A'}
            </td>
            <td>
              {student.previousGPA ? (
                <span className={`${styles.gpaBadge} ${parseFloat(student.previousGPA) >= 3.5 ? styles.highGpa : parseFloat(student.previousGPA) >= 2.5 ? styles.mediumGpa : styles.lowGpa}`}>
                  {student.previousGPA}
                </span>
              ) : (
                <span className={styles.gpaBadge}>N/A</span>
              )}
            </td>
            <td>
              <span className={styles.yearBadge}>
                {student.enrollmentYear || 'N/A'}
              </span>
            </td>
            <td>
              <span className={`${styles.statusBadge} ${styles[student.status] || ''}`}>
                {student.status ? student.status.charAt(0).toUpperCase() + student.status.slice(1) : 'N/A'}
              </span>
            </td>
            <td>
              <div className={styles.actions}>
                <button 
                  className={`${styles.actionBtn} ${styles.viewBtn}`}
                  onClick={() => onView(student.id)}
                  title="View"
                >
                  <FaEye />
                </button>
                <button 
                  className={`${styles.actionBtn} ${styles.editBtn}`}
                  onClick={() => onEdit(student.id)}
                  title="Edit"
                >
                  <FaEdit />
                </button>
                <button 
                  className={`${styles.actionBtn} ${styles.deleteBtn}`}
                  onClick={() => onDelete(student.id)}
                  title="Delete"
                >
                  <FaTrash />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default StudentTable;