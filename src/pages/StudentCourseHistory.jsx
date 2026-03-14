import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaArrowLeft, FaHistory, FaBook, FaGraduationCap, 
  FaCheckCircle, FaClock, FaTimesCircle, FaExclamationTriangle
} from 'react-icons/fa';
import styles from '../styles/viewStudentHistory.module.css';

const API_URL = 'http://localhost:5000/api';

const CourseHistoryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    total_courses: 0,
    completed_courses: 0,
    current_courses: 0,
    dropped_courses: 0,
    total_credits: 0
  });
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentId, setStudentId] = useState('');

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  useEffect(() => {
    fetchStudentData();
  }, [id]);

  const fetchStudentData = async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      if (!token) {
        navigate('/login');
        return;
      }

      const studentResponse = await axios.get(`${API_URL}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (studentResponse.data.success) {
        const studentData = studentResponse.data.student || studentResponse.data.data?.student || studentResponse.data.data;
        
        if (studentData) {
          const name = studentData.name || 
                      `${studentData.firstName || studentData.first_name || ''} ${studentData.lastName || studentData.last_name || ''}`.trim();
          
          setStudentName(name || 'Unknown Student');
          setStudentEmail(studentData.email || '');
          setStudentId(studentData.studentId || studentData.student_id || id);
          
          await fetchCourseHistory(id, token);
        }
      } else {
        setError('Student not found');
        setLoading(false);
      }
    } catch (err) {
      console.error('Error fetching student:', err);
      setError('Failed to load student data');
      setLoading(false);
    }
  };

  const fetchCourseHistory = async (studentId, token) => {
    try {
      const response = await axios.get(`${API_URL}/course-history/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        const historyData = response.data.data?.history || [];
        const statsData = response.data.data?.statistics || {};
        
        setCourses(historyData);
        setStats({
          total_courses: statsData.total_courses || historyData.length,
          completed_courses: statsData.completed_courses || 0,
          current_courses: statsData.current_courses || 0,
          dropped_courses: statsData.dropped_courses || 0,
          total_credits: statsData.total_credits || 0
        });
      } else {
        setError('Failed to load course history');
      }
    } catch (err) {
      console.error('Error fetching history:', err);
      if (err.response?.status === 404) {
        setCourses([]);
        setStats({
          total_courses: 0,
          completed_courses: 0,
          current_courses: 0,
          dropped_courses: 0,
          total_credits: 0
        });
      } else {
        setError('Failed to load course history');
      }
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    const statusLower = String(status || '').toLowerCase();
    switch(statusLower) {
      case 'completed':
        return <FaCheckCircle style={{ color: '#10b981', marginRight: '6px' }} />;
      case 'dropped':
        return <FaTimesCircle style={{ color: '#ef4444', marginRight: '6px' }} />;
      case 'enrolled':
        return <FaClock style={{ color: '#f59e0b', marginRight: '6px' }} />;
      default:
        return <FaClock style={{ color: '#6b7280', marginRight: '6px' }} />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getStatusClass = (status) => {
    const statusLower = String(status || '').toLowerCase();
    switch(statusLower) {
      case 'completed': return styles.completed;
      case 'enrolled': return styles.enrolled;
      case 'dropped': return styles.dropped;
      default: return '';
    }
  };

  const formatStatus = (status) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading course history...</p>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles.historyPage}>
        <div className={styles.whiteContainer}>
          {/* Header */}
          <div className={styles.headerSection}>
            <button className={styles.backBtn} onClick={() => navigate(`/student/${id}`)}>
              <FaArrowLeft /> Back to Student
            </button>
            <h1 className={styles.pageTitle}>
              <FaHistory /> Course History
            </h1>
          </div>

          {/* Student Info */}
          {studentName && (
            <div className={styles.studentInfo}>
              <h2>{studentName}</h2>
              <p>
                {studentEmail && <span>{studentEmail} | </span>}
                ID: {studentId || id}
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className={styles.errorMessage}>
              <FaExclamationTriangle /> {error}
              <button onClick={fetchStudentData} className={styles.retryBtn}>
                Retry
              </button>
            </div>
          )}

          {/* Statistics Cards */}
          {stats && (
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: '#e0e7ff', color: '#4f46e5' }}>
                  <FaBook />
                </div>
                <div className={styles.statContent}>
                  <h3>Total Courses</h3>
                  <p className={styles.statNumber}>{stats.total_courses}</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: '#d1fae5', color: '#059669' }}>
                  <FaCheckCircle />
                </div>
                <div className={styles.statContent}>
                  <h3>Completed</h3>
                  <p className={styles.statNumber}>{stats.completed_courses}</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: '#fef3c7', color: '#d97706' }}>
                  <FaClock />
                </div>
                <div className={styles.statContent}>
                  <h3>Current</h3>
                  <p className={styles.statNumber}>{stats.current_courses}</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: '#fee2e2', color: '#dc2626' }}>
                  <FaTimesCircle />
                </div>
                <div className={styles.statContent}>
                  <h3>Dropped</h3>
                  <p className={styles.statNumber}>{stats.dropped_courses}</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: '#e0e7ff', color: '#4f46e5' }}>
                  <FaGraduationCap />
                </div>
                <div className={styles.statContent}>
                  <h3>Total Credits</h3>
                  <p className={styles.statNumber}>{stats.total_credits}</p>
                </div>
              </div>
            </div>
          )}

          {/* Courses Table */}
          <div className={styles.tableSection}>
            <h3>Course Enrollment History ({courses.length})</h3>
            
            {courses.length > 0 ? (
              <div className={styles.tableContainer}>
                <table className={styles.historyTable}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Course Code</th>
                      <th>Course Name</th>
                      <th>Credits</th>
                      <th>Semester</th>
                      <th>Year</th>
                      <th>Enrollment Date</th>
                      <th>Status</th>
                      <th>Grade</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((course, index) => (
                      <tr key={course.id || index}>
                        <td className={styles.numberCell}>{index + 1}</td>
                        <td>
                          <span className={styles.courseCode}>
                            {course.course_code || course.courseCode || '-'}
                          </span>
                        </td>
                        <td className={styles.courseName}>
                          {course.course_name || course.courseName || '-'}
                        </td>
                        <td className={styles.creditsCell}>{course.credits || '-'}</td>
                        <td>{course.semester || '-'}</td>
                        <td>{course.enrollment_year || course.year || '-'}</td>
                        <td>{formatDate(course.enrollment_date || course.enrollmentDate)}</td>
                        <td>
                          <span className={`${styles.statusBadge} ${getStatusClass(course.status)}`}>
                            {getStatusIcon(course.status)}
                            {formatStatus(course.status)}
                          </span>
                        </td>
                        <td>{course.grade || '-'}</td>
                        <td>{course.score || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.emptyState}>
                <FaHistory className={styles.emptyIcon} />
                <h3>No Course History Found</h3>
                <p>This student hasn't enrolled in any courses yet.</p>
                <div className={styles.emptyStateActions}>
                  <button className={styles.primaryBtn} onClick={() => navigate(`/students/${id}/enroll`)}>
                    <FaBook /> Enroll in Courses
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default CourseHistoryPage;