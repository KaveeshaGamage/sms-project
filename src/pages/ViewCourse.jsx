import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import { 
  FaUsers, FaClock, FaCalendarAlt, FaMapMarkerAlt, 
  FaGraduationCap, FaChalkboardTeacher, FaEdit, 
  FaArrowLeft, FaUserGraduate, FaEnvelope,
  FaPhone, FaIdCard
} from 'react-icons/fa';
import styles from '../styles/viewCourse.module.css';

const API_URL = 'http://localhost:5000/api';

const ViewCourse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Get token from storage
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  useEffect(() => {
    fetchCourseData();
  }, [id]);

  const fetchCourseData = async () => {
    setLoading(true);
    try {
      const token = getToken();
      console.log('📚 Fetching course with students for ID:', id);
      
      // Use the /with-students endpoint to get enrolled students
      const response = await axios.get(`${API_URL}/courses/${id}/with-students`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('✅ API Response:', response.data);

      if (response.data.success) {
        setCourse(response.data.course);
        setEnrolledStudents(response.data.enrolledStudents || []);
        console.log('👥 Enrolled Students:', response.data.enrolledStudents);
      }
    } catch (error) {
      console.error('❌ Error fetching course:', error);
      
      if (error.response?.status === 401) {
        setError('Session expired. Please login again.');
        setTimeout(() => navigate('/login'), 2000);
      } else if (error.response?.status === 404) {
        setError('Course not found');
      } else {
        setError('Failed to load course details');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    navigate(`/edit-course/${id}`);
  };

  const handleViewStudent = (studentId) => {
    navigate(`/student/${studentId}`);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles['view-course-page']}>
          <div className={styles['loading-container']}>
            <div className={styles['loading-spinner']}></div>
            <p className={styles['loading-text']}>Loading course details...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !course) {
    return (
      <>
        <Header />
        <div className={styles['view-course-page']}>
          <div className={styles['not-found-container']}>
            <div className={styles['not-found-icon']}>📚</div>
            <h2 className={styles['not-found-title']}>{error || 'Course Not Found'}</h2>
            <p className={styles['not-found-text']}>
              {error ? 'Please try again.' : 'The course you\'re looking for doesn\'t exist or has been removed.'}
            </p>
            <button onClick={() => navigate('/courses')} className={styles['back-btn-primary']}>
              <FaArrowLeft /> Back to Courses
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles['view-course-page']}>
        <div className={styles['content-wrapper']}>
          <div className={styles['view-course-container']}>
            <div className={styles['view-course-header']}>
              <button className={styles['back-btn']} onClick={() => navigate('/courses')}>
                <FaArrowLeft /> Back to Courses
              </button>
              
              <button className={styles['edit-course-btn']} onClick={handleEdit}>
                <FaEdit /> Edit Course
              </button>
            </div>

            <div className={styles['course-title-section']}>
              <div className={styles['course-id-badge-large']}>{course.courseId}</div>
              <h1 className={styles['course-title']}>{course.name}</h1>
              <div className={styles['title-meta']}>
                <span className={styles['course-department-badge']}>{course.department}</span>
                <span className={`${styles['course-status-badge']} ${styles[`status-${course.status}`]}`}>
                  {course.status ? course.status.charAt(0).toUpperCase() + course.status.slice(1) : 'Active'}
                </span>
              </div>
            </div>

            <div className={styles['course-info-grid']}>
              <div className={styles['course-description-card']}>
                <h2 className={styles['section-title']}>
                  <span className={styles['section-icon']}>📝</span>
                  Course Description
                </h2>
                <p className={styles['description-text']}>{course.description || 'No description available.'}</p>
                
                <div className={styles['course-meta-tags']}>
                  <span className={styles['meta-tag']}>{course.category}</span>
                </div>
              </div>

              <div className={styles['course-details-card']}>
                <h2 className={styles['section-title']}>
                  <span className={styles['section-icon']}>📊</span>
                  Course Details
                </h2>
                
                <div className={styles['details-grid']}>
                  <div className={styles['detail-item']}>
                    <div className={styles['detail-icon-wrapper']}>
                      <FaUsers className={styles['detail-icon']} />
                    </div>
                    <div className={styles['detail-content']}>
                      <span className={styles['detail-label']}>Participants</span>
                      <span className={styles['detail-value']}>{course.participants || 0} Students</span>
                    </div>
                  </div>
                  
                  <div className={styles['detail-item']}>
                    <div className={styles['detail-icon-wrapper']}>
                      <FaCalendarAlt className={styles['detail-icon']} />
                    </div>
                    <div className={styles['detail-content']}>
                      <span className={styles['detail-label']}>Schedule</span>
                      <span className={styles['detail-value']}>{course.courseDays || 'Not scheduled'}</span>
                    </div>
                  </div>
                  
                  <div className={styles['detail-item']}>
                    <div className={styles['detail-icon-wrapper']}>
                      <FaClock className={styles['detail-icon']} />
                    </div>
                    <div className={styles['detail-content']}>
                      <span className={styles['detail-label']}>Time</span>
                      <span className={styles['detail-value']}>{course.courseTime || 'Not set'}</span>
                    </div>
                  </div>
                  
                  <div className={styles['detail-item']}>
                    <div className={styles['detail-icon-wrapper']}>
                      <FaMapMarkerAlt className={styles['detail-icon']} />
                    </div>
                    <div className={styles['detail-content']}>
                      <span className={styles['detail-label']}>Venue</span>
                      <span className={styles['detail-value']}>{course.venue || 'Not assigned'}</span>
                    </div>
                  </div>
                  
                  <div className={styles['detail-item']}>
                    <div className={styles['detail-icon-wrapper']}>
                      <FaGraduationCap className={styles['detail-icon']} />
                    </div>
                    <div className={styles['detail-content']}>
                      <span className={styles['detail-label']}>Credits</span>
                      <span className={styles['detail-value']}>{course.credits} {course.credits === 1 ? 'Credit' : 'Credits'}</span>
                    </div>
                  </div>
                  
                  <div className={styles['detail-item']}>
                    <div className={styles['detail-icon-wrapper']}>
                      <FaChalkboardTeacher className={styles['detail-icon']} />
                    </div>
                    <div className={styles['detail-content']}>
                      <span className={styles['detail-label']}>Lecturer</span>
                      <span className={`${styles['detail-value']} ${styles['lecturer-name']}`}>{course.lecturer || 'Not assigned'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles['enrolled-students-section']}>
              <div className={styles['section-header']}>
                <h2 className={styles['section-title']}>
                  <span className={styles['section-icon']}>👥</span>
                  Enrolled Students
                </h2>
                <span className={styles['student-count']}>
                  {enrolledStudents.length} {enrolledStudents.length === 1 ? 'student' : 'students'} enrolled
                </span>
              </div>
              
              {enrolledStudents.length > 0 ? (
                <div className={styles['students-table-container']}>
                  <table className={styles['enrolled-students-table']}>
                    <thead>
                      <tr>
                        <th>Student ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Department</th>
                        <th>Semester</th>
                        <th>Enrollment Year</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledStudents.map(student => (
                        <tr 
                          key={student.id} 
                          className={styles['student-row']}
                          onClick={() => handleViewStudent(student.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td>
                            <span className={styles['student-id-badge']}>{student.studentId}</span>
                          </td>
                          <td className={styles['student-name']}>
                            <FaUserGraduate className={styles['student-name-icon']} />
                            {student.first_name} {student.last_name}
                          </td>
                          <td className={styles['student-email']}>
                            <FaEnvelope className={styles['detail-icon-small']} /> {student.email}
                          </td>
                          <td>
                            {student.phone && (
                              <><FaPhone className={styles['detail-icon-small']} /> {student.phone}</>
                            )}
                          </td>
                          <td>{student.department}</td>
                          <td>
                            <span className={styles['semester-badge']}>Semester {student.semester}</span>
                          </td>
                          <td>
                           <span className={styles.infoValue}>
            {student.enrollment_year || student.enrollmentYear || 'N/A'} 

          </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={styles['no-students-message']}>
                  <div className={styles['empty-state-icon']}>👥</div>
                  <p className={styles['empty-state-text']}>No students enrolled in this course yet.</p>
                  <button className={styles['btn-secondary']} onClick={() => navigate('/students')}>
                    Browse Students
                  </button>
                </div>
              )}
            </div>
            
            {/* Debug Info - Remove in production */}
            {course._debug && process.env.NODE_ENV === 'development' && (
              <div className={styles['debug-info']}>
                <small>Debug: Matched by {course._debug.matchMethod} | Course ID: {course._debug.courseId} | Code: {course._debug.courseCode}</small>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ViewCourse;