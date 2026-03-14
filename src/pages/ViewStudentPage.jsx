import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaHistory, FaCalendarAlt, FaBook, FaUser, FaEnvelope, FaPhone,
  FaMapMarkerAlt, FaUniversity, FaGraduationCap, FaIdCard, FaEdit,
  FaArrowLeft, FaPlus, FaCheckCircle, FaTimesCircle, FaClock
} from 'react-icons/fa';
import styles from '../styles/viewStudent.module.css';

const API_URL = 'http://localhost:5000/api';

const ViewStudentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('personal');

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

      const response = await axios.get(`${API_URL}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        // Backend returns: { success, student, data: { student } }
        const studentData = response.data.student || response.data.data?.student || response.data.data;
        if (studentData) {
          setStudent(studentData);
        } else {
          setError('Student data not found in response');
        }
      } else {
        setError(response.data.message || 'Failed to load student details');
      }
    } catch (error) {
      console.error('Error fetching student:', error);
      if (error.response?.status === 401) {
        setError('Session expired. Please login again.');
        setTimeout(() => navigate('/login'), 2000);
      } else if (error.response?.status === 404) {
        setError('Student not found');
      } else if (!error.response) {
        setError('Cannot connect to server. Make sure the backend is running.');
      } else {
        setError(error.response?.data?.message || 'Failed to load student details');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'completed': return <FaCheckCircle style={{ color: '#10b981' }} />;
      case 'dropped': return <FaTimesCircle style={{ color: '#ef4444' }} />;
      default: return <FaClock style={{ color: '#f59e0b' }} />;
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading student details...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !student) {
    return (
      <>
        <Header />
        <div className={styles.errorContainer}>
          <div className={styles.errorIcon}>❌</div>
          <h2 className={styles.errorTitle}>{error || 'Student not found'}</h2>
          <div className={styles.errorActions}>
            <button onClick={fetchStudentData} className={styles.btnPrimary}>
              Try Again
            </button>
            <button onClick={() => navigate('/students')} className={styles.btnSecondary}>
              ← Back to Students
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const studentName = student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim();
  
  // Filter courses to show only enrolled ones
  const allCourses = student.courses || [];
  const enrolledCourses = allCourses.filter(course => 
    course.status === 'enrolled' || course.status === 'active' || !course.status
  );
  
  // Use enrolledCourses for display
  const courses = enrolledCourses;
  
  // Optional: get counts for completed/dropped
  const completedCount = allCourses.filter(c => c.status === 'completed').length;
  const droppedCount = allCourses.filter(c => c.status === 'dropped').length;

  return (
    <>
      <Header />
      <div className={styles.viewStudentContainer}>
        <div className={styles.whiteContainer}>
          {/* Header */}
          <div className={styles.viewHeader}>
            <button className={styles.backBtn} onClick={() => navigate('/students')}>
              <FaArrowLeft /> Back to Students
            </button>
            <div className={styles.viewHeaderContent}>
              <div className={styles.studentAvatar}>
                {studentName.charAt(0).toUpperCase()}
              </div>
              <div className={styles.studentHeaderInfo}>
                <h1>{studentName}</h1>
                <div className={styles.studentMeta}>
                  <span className={styles.studentIdBadge}>
                    <FaIdCard /> {student.studentId || 'N/A'}
                  </span>
                  <span className={`${styles.statusBadge} ${styles[`status-${student.status}`]}`}>
                    {student.status ? student.status.charAt(0).toUpperCase() + student.status.slice(1) : 'Unknown'}
                  </span>
                  <span className={styles.emailBadge}>
                    <FaEnvelope /> {student.email}
                  </span>
                </div>
              </div>
              <button className={styles.editProfileBtn} onClick={() => navigate(`/edit-student/${id}`)}>
                <FaEdit /> Edit Profile
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className={styles.quickStats}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><FaUniversity /></div>
              <div className={styles.statContent}>
                <h3>Faculty</h3>
                <p>{student.faculty || 'N/A'}</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><FaGraduationCap /></div>
              <div className={styles.statContent}>
                <h3>Department</h3>
                <p>{student.department || 'N/A'}</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><FaCalendarAlt /></div>
              <div className={styles.statContent}>
                <h3>Semester</h3>
                <p>Semester {student.semester || 'N/A'}</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><FaBook /></div>
              <div className={styles.statContent}>
                <h3>Courses</h3>
                <p>{courses.length} Enrolled</p>
              </div>
            </div>
          </div>

          {/* Course History Button */}
          <div className={styles.courseHistoryHeader}>
            <h3>Course Enrollment History</h3>
            <button className={styles.historyToggleBtn} onClick={() => navigate(`/student/${id}/history`)}>
              <FaHistory /> View Full History
            </button>
          </div>

          {/* Tabs */}
          <div className={styles.viewTabs}>
            {['personal', 'academic', 'courses', 'contact'].map(tab => (
              <button
                key={tab}
                className={`${styles.viewTab} ${activeTab === tab ? styles.active : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'personal' && <><FaUser /> Personal Info</>}
                {tab === 'academic' && <><FaUniversity /> Academic Info</>}
                {tab === 'courses' && <><FaBook /> Courses ({courses.length})</>}
                {tab === 'contact' && <><FaEnvelope /> Contact Info</>}
              </button>
            ))}
          </div>

          <div className={styles.viewTabContent}>
            {/* Personal Tab */}
            {activeTab === 'personal' && (
              <div className={styles.personalInfoGrid}>
                <div className={styles.infoCard}>
                  <h3>Basic Information</h3>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Full Name</span>
                      <span className={styles.infoValue}>{studentName}</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Date of Birth</span>
                      <span className={styles.infoValue}>{formatDate(student.dateOfBirth)}</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Gender</span>
                      <span className={styles.infoValue}>{student.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : 'N/A'}</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Nationality</span>
                      <span className={styles.infoValue}>{student.nationality || 'N/A'}</span>
                    </div>
                  </div>
                </div>
                <div className={styles.infoCard}>
                  <h3>Student Identification</h3>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Student ID</span>
                     <span className={`${styles.infoValue} ${styles.idValue}`}>
            {student.student_id || student.studentId || 'N/A'}  </span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Status</span>
                      <span className={`${styles.infoValue} ${styles[`status-${student.status}`]}`}>
                        {student.status ? student.status.charAt(0).toUpperCase() + student.status.slice(1) : 'N/A'}
                      </span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Enrollment Year</span>
                      <span className={styles.infoValue}>
            {student.enrollment_year || student.enrollmentYear || 'N/A'} 

          </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Academic Tab */}
            {activeTab === 'academic' && (
              <div className={styles.academicInfoGrid}>
                <div className={`${styles.infoCard} ${styles.fullWidth}`}>
                  <h3>Academic Details</h3>
                  <div className={styles.infoGrid}>
                    {[
                      { label: 'Faculty', value: student.faculty },
                      { label: 'Department', value: student.department },
                      { label: 'Semester', value: student.semester ? `Semester ${student.semester}` : null },
                      { label: 'Enrollment Year', value: student.enrollmentYear },
                      { label: 'Previous GPA', value: student.previousGPA || student.gpa }
                    ].map(({ label, value }) => (
                      <div key={label} className={styles.infoItem}>
                        <span className={styles.infoLabel}>{label}</span>
                        <span className={styles.infoValue}>{value || 'N/A'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div className={styles.coursesTab}>
                <div className={styles.coursesHeader}>
                  <h3>Enrolled Courses ({courses.length})</h3>
                  <button className={styles.addCourseBtn} onClick={() => navigate(`/edit-student/${id}`)}>
                    <FaPlus /> Add Course
                  </button>
                </div>
                {courses.length > 0 ? (
                  <div className={styles.coursesTableContainer}>
                    <table className={styles.viewCoursesTable}>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Course Name</th>
                          <th>Course Code</th>
                          <th>Semester</th>
                          <th>Credits</th>
                          <th>Enrollment Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courses.map((course, index) => (
                          <tr key={course.id || index}>
                            <td><span className={styles.courseNumber}>{index + 1}</span></td>
                            <td>
                              <div className={styles.courseNameCell}>
                                <span className={styles.courseName}>{course.name || course.courseName || 'N/A'}</span>
                              </div>
                            </td>
                            <td>
                              <span className={styles.courseIdBadge}>
                                {course.course_code || course.courseId || 'N/A'}
                              </span>
                            </td>
                            <td>{course.semester ? `Semester ${course.semester}` : 'N/A'}</td>
                            <td>{course.credits || 'N/A'}</td>
                            <td>{formatDate(course.enrollment_date || course.enrollmentDate)}</td>
                            <td>
                              <span className={`${styles.courseStatus} ${styles[course.status] || ''}`}>
                                {getStatusIcon(course.status)}
                                {course.status ? course.status.charAt(0).toUpperCase() + course.status.slice(1) : 'Enrolled'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className={styles.noCoursesView}>
                    <div className={styles.noCoursesIcon}>📚</div>
                    <h4>No courses enrolled</h4>
                    <p>This student hasn't enrolled in any courses yet.</p>
                    <button className={styles.btnPrimary} onClick={() => navigate(`/edit-student/${id}`)}>
                      <FaPlus /> Enroll in Courses
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Contact Tab */}
            {activeTab === 'contact' && (
              <div className={styles.contactInfoGrid}>
                <div className={styles.infoCard}>
                  <h3>Contact Information</h3>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Email Address</span>
                      <span className={`${styles.infoValue} ${styles.emailValue}`}>{student.email || 'N/A'}</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Phone Number</span>
                      <span className={styles.infoValue}>{student.phone || 'N/A'}</span>
                    </div>
                  </div>
                </div>
                <div className={styles.infoCard}>
                  <h3>Address</h3>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Street Address</span>
                      <span className={styles.infoValue}>{student.address || 'N/A'}</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>City</span>
                      <span className={styles.infoValue}>{student.city || 'N/A'}</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>ZIP Code</span>
                      <span className={styles.infoValue}>{student.zipCode || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className={styles.viewActionButtons}>
            <button className={styles.btnSecondary} onClick={() => navigate('/students')}>
              Back to List
            </button>
            <button className={styles.btnPrimary} onClick={() => navigate(`/edit-student/${id}`)}>
              <FaEdit /> Edit Student
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ViewStudentPage;