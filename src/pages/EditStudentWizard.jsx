import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaArrowLeft, FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt, FaUniversity,
  FaBook, FaEye, FaPlus, FaTrash, FaCheckCircle, FaSave, FaTimes, FaSearch,
  FaCheck
} from 'react-icons/fa';
import styles from '../styles/editStudent.module.css';

const API_URL = 'http://localhost:5000/api';

const EditStudentWizard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [progressWidth, setProgressWidth] = useState('0%');
  const [error, setError] = useState('');
  const [availableCourses, setAvailableCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [showCourseDropdown, setShowCourseDropdown] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const dropdownRef = useRef(null);

  // Modal states
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingCourse, setCompletingCourse] = useState(null);
  const [completeForm, setCompleteForm] = useState({ grade: '', score: '' });

  const [formData, setFormData] = useState({
    firstName: '', lastName: '', dateOfBirth: '', gender: '', nationality: '',
    email: '', phone: '', address: '', zipCode: '', city: '',
    studentId: '', semester: '', faculty: '', department: '',
    status: 'active', previousGPA: '',
    enrollmentYear: new Date().getFullYear().toString(),
    courses: [],
    currentCourse: {
      name: '', semester: '', courseId: '', credits: '',
      enrollmentDate: new Date().toISOString().split('T')[0],
      courseDbId: '',
      department: '',
      faculty: '',
      lecturer: '',
      category: ''
    }
  });
  const [errors, setErrors] = useState({});

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  useEffect(() => {
    setProgressWidth(`${((step - 1) / 4) * 100}%`);
  }, [step]);

  useEffect(() => {
    fetchStudentData();
    fetchAvailableCourses();
  }, [id]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowCourseDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchStudentData = async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      if (!token) { navigate('/login'); return; }

      const response = await axios.get(`${API_URL}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('📥 Student API Response:', response.data);

      if (response.data.success) {
        const studentData = response.data.student || response.data.data?.student || response.data.data;

        if (studentData) {
          console.log('📚 Student courses from backend:', studentData.courses);
          
          // Format courses – keep ALL courses (enrolled, completed, dropped)
          const formattedCourses = (studentData.courses || []).map(course => ({
            id: course.id,
            dbId: course.id,
            courseDbId: course.course_id,
            name: course.course_name || course.name || '',
            courseId: course.course_code || course.courseId || '',
            semester: course.semester ? String(course.semester) : '',
            credits: course.credits || '',
            enrollmentDate: course.enrollment_date ? course.enrollment_date.split('T')[0] : 
                           course.enrollmentDate ? course.enrollmentDate.split('T')[0] : 
                           new Date().toISOString().split('T')[0],
            status: course.status || 'enrolled',
            grade: course.grade || '',
            score: course.score || '',
            department: course.department || '',
            lecturer: course.lecturer || ''
          }));

          console.log('✅ Formatted courses for state:', formattedCourses);

          setFormData(prev => ({
            ...prev,
            firstName: studentData.first_name || studentData.firstName || '',
            lastName: studentData.last_name || studentData.lastName || '',
            dateOfBirth: studentData.date_of_birth ? studentData.date_of_birth.split('T')[0] : 
                        studentData.dateOfBirth ? studentData.dateOfBirth.split('T')[0] : '',
            gender: studentData.gender || '',
            nationality: studentData.nationality || '',
            email: studentData.email || '',
            phone: studentData.phone || '',
            address: studentData.address || '',
            zipCode: studentData.zip_code || studentData.zipCode || '',
            city: studentData.city || '',
            studentId: studentData.student_id || studentData.studentId || '',
            semester: studentData.semester ? String(studentData.semester) : '',
            faculty: studentData.faculty || '',
            department: studentData.department || '',
            status: studentData.status || 'active',
            previousGPA: studentData.previous_gpa || studentData.previousGPA || studentData.gpa || '',
            enrollmentYear: studentData.enrollment_year ? String(studentData.enrollment_year) : 
                           studentData.enrollmentYear ? String(studentData.enrollmentYear) : 
                           new Date().getFullYear().toString(),
            courses: formattedCourses
          }));
        } else {
          setError('Student data not found');
        }
      } else {
        setError(response.data.message || 'Failed to load student data');
      }
    } catch (err) {
      console.error('❌ Error fetching student:', err);
      if (err.response?.status === 401) {
        navigate('/login');
      } else if (err.response?.status === 404) {
        setError('Student not found');
      } else if (!err.response) {
        setError('Cannot connect to server. Make sure backend is running.');
      } else {
        setError(err.response?.data?.message || 'Failed to load student data');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableCourses = async () => {
    setLoadingCourses(true);
    setFetchError('');
    try {
      const token = getToken();
      const response = await axios.get(`${API_URL}/students/courses/available`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('📚 Available courses:', response.data);
      
      if (response.data.success) {
        setAvailableCourses(response.data.courses || []);
        setFilteredCourses(response.data.courses || []);
        
        if (response.data.courses?.length === 0) {
          setFetchError('No courses found in database. Please add courses first.');
        }
      } else {
        setFetchError(response.data.message || 'Failed to fetch courses');
      }
    } catch (err) {
      console.error('❌ Failed to fetch courses:', err);
      setFetchError(err.response?.data?.message || 'Error connecting to server');
    } finally {
      setLoadingCourses(false);
    }
  };

  const handleCourseSearch = (term) => {
    setCourseSearchTerm(term);
    if (!term.trim()) { 
      setFilteredCourses(availableCourses); 
      return; 
    }
    const filtered = availableCourses.filter(c =>
      c.name?.toLowerCase().includes(term.toLowerCase()) ||
      (c.courseId || '').toLowerCase().includes(term.toLowerCase()) ||
      (c.department || '').toLowerCase().includes(term.toLowerCase()) ||
      (c.lecturer || '').toLowerCase().includes(term.toLowerCase())
    );
    setFilteredCourses(filtered);
  };

  const handleSelectCourse = (course) => {
    setFormData(prev => ({
      ...prev,
      currentCourse: {
        name: course.name || '',
        courseId: course.courseId || '',
        credits: course.credits || '',
        semester: prev.semester || '1',
        enrollmentDate: new Date().toISOString().split('T')[0],
        courseDbId: course.id,
        department: course.department || '',
        faculty: course.faculty || '',
        lecturer: course.lecturer || '',
        category: course.category || ''
      }
    }));
    setCourseSearchTerm(course.name);
    setShowCourseDropdown(false);
  };

  const handleAddCourse = () => {
    const { name, courseId, credits, semester, enrollmentDate, courseDbId, lecturer, department } = formData.currentCourse;
    
    if (!name || !courseDbId) { 
      alert('Please select a course from the list.'); 
      return; 
    }

    if (!semester) {
      alert('Please select a semester for this course.');
      return;
    }

    const already = formData.courses.some(c => c.courseDbId === courseDbId);
    if (already) { 
      alert('This course is already added.'); 
      return; 
    }

    setFormData(prev => ({
      ...prev,
      courses: [...prev.courses, { 
        name, 
        courseId, 
        credits, 
        semester, 
        enrollmentDate, 
        courseDbId, 
        id: courseDbId,
        lecturer,
        department,
        status: 'enrolled'
      }],
      currentCourse: { 
        name: '', semester: '', courseId: '', credits: '', 
        enrollmentDate: new Date().toISOString().split('T')[0], 
        courseDbId: '',
        department: '',
        faculty: '',
        lecturer: '',
        category: ''
      }
    }));
    setCourseSearchTerm('');
  };

  const handleDropCourse = async (course) => {
    if (!window.confirm(`Are you sure you want to drop ${course.name}?`)) return;

    try {
      const token = getToken();
      console.log('🔄 Dropping course:', {
        studentId: id,
        courseDbId: course.courseDbId,
        courseName: course.name
      });

      const response = await axios.put(
        `${API_URL}/students/${id}/courses/${course.courseDbId}`,
        { status: 'dropped' },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setFormData(prev => ({
          ...prev,
          courses: prev.courses.filter(c => c.courseDbId !== course.courseDbId)
        }));
      } else {
        alert(response.data.message || 'Failed to drop course');
      }
    } catch (err) {
      console.error('❌ Failed to drop course:', err);
      console.error('Error response:', err.response?.data);
      alert(err.response?.data?.message || 'Failed to drop course');
    }
  };

  const handleCompleteClick = (course) => {
    console.log('🎯 Completing course:', course);
    setCompletingCourse(course);
    setCompleteForm({ grade: course.grade || '', score: course.score || '' });
    setShowCompleteModal(true);
  };

  // ✅ FIXED: This function now UPDATES the course instead of REMOVING it
  const handleCompleteSubmit = async () => {
    if (!completeForm.grade.trim() || !completeForm.score.trim()) {
      alert('Please enter both grade and score.');
      return;
    }

    try {
      const token = getToken();
      
      console.log('📤 Completing course with data:', {
        studentId: id,
        courseDbId: completingCourse.courseDbId,
        courseName: completingCourse.name,
        grade: completeForm.grade,
        score: completeForm.score
      });

      const response = await axios.put(
        `${API_URL}/students/${id}/courses/${completingCourse.courseDbId}`,
        { 
          status: 'completed',
          grade: completeForm.grade,
          score: parseFloat(completeForm.score)
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        // ✅ FIXED: Update the course status to 'completed' instead of removing it
        setFormData(prev => ({
          ...prev,
          courses: prev.courses.map(c => 
            c.courseDbId === completingCourse.courseDbId 
              ? { 
                  ...c, 
                  status: 'completed',
                  grade: completeForm.grade,
                  score: parseFloat(completeForm.score)
                } 
              : c
          )
        }));
        setShowCompleteModal(false);
        setCompletingCourse(null);
      } else {
        alert(response.data.message || 'Failed to complete course');
      }
    } catch (err) {
      console.error('❌ Failed to complete course:', err);
      console.error('Error response:', err.response?.data);
      alert(err.response?.data?.message || 'Failed to complete course');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleCurrentCourseChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, currentCourse: { ...prev.currentCourse, [name]: value } }));
  };

  const validateStep = (s) => {
    const newErrors = {};
    if (s === 1) {
      if (!formData.firstName.trim()) newErrors.firstName = 'First name required';
      if (!formData.lastName.trim()) newErrors.lastName = 'Last name required';
    }
    if (s === 2) {
      if (!formData.email.trim()) newErrors.email = 'Email required';
      else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email';
    }
    if (s === 3) {
      if (!formData.studentId.trim()) newErrors.studentId = 'Student ID required';
      if (!formData.faculty.trim()) newErrors.faculty = 'Faculty required';
      if (!formData.department.trim()) newErrors.department = 'Department required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => { if (validateStep(step)) setStep(prev => Math.min(prev + 1, 5)); };
  const handlePrev = () => setStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = async () => {
    if (!validateStep(step)) return;
    setSubmitting(true);
    try {
      const token = getToken();
      const payload = {
        ...formData,
        previousGPA: formData.previousGPA ? parseFloat(formData.previousGPA) : null,
        enrollmentYear: parseInt(formData.enrollmentYear),
        semester: formData.semester ? parseInt(formData.semester) : null,
        courses: formData.courses.map(c => ({
          courseDbId: c.courseDbId,
          courseId: c.courseId,
          name: c.name,
          credits: c.credits,
          semester: parseInt(c.semester || formData.semester || 1),
          enrollmentDate: c.enrollmentDate || new Date().toISOString().split('T')[0],
          status: c.status || 'enrolled',
          grade: c.grade,
          score: c.score
        }))
      };

      const response = await axios.put(`${API_URL}/students/${id}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        alert('Student updated successfully!');
        navigate(`/student/${id}`);
      } else {
        alert(response.data.message || 'Failed to update student');
      }
    } catch (err) {
      console.error('Update error:', err);
      alert(err.response?.data?.message || 'Failed to update student.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', flexDirection: 'column', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid #e5e7eb', borderTop: '4px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          <p style={{ color: '#6b7280' }}>Loading student data...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px', padding: '20px' }}>
          <div style={{ fontSize: '48px' }}>❌</div>
          <h2 style={{ color: '#dc2626' }}>{error}</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={fetchStudentData} style={{ padding: '10px 20px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Retry
            </button>
            <button onClick={() => navigate('/students')} style={{ padding: '10px 20px', background: '#6b7280', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Back to Students
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const steps = ['Personal', 'Contact', 'Academic', 'Courses', 'Review'];

  // Helper function to get status badge style
  const getStatusBadge = (status) => {
    switch(status) {
      case 'completed':
        return { background: '#d1fae5', color: '#059669' };
      case 'dropped':
        return { background: '#fee2e2', color: '#dc2626' };
      default:
        return { background: '#dbeafe', color: '#2563eb' };
    }
  };

  return (
    <>
      <Header />
      <div className={styles['editStudent-page']}>
        <div className={styles['white-container']}>
          <div className={styles['header-section']}>
            <button className={styles['back-btn']} onClick={() => navigate(`/student/${id}`)}>
              <FaArrowLeft /> Back to Student
            </button>
            <h1 className={styles['page-title']}>
              Edit Student: {formData.firstName} {formData.lastName}
            </h1>
            <button className={styles['view-btn']} onClick={() => navigate(`/student/${id}`)}>
              <FaEye /> View Profile
            </button>
          </div>

          {/* Progress */}
          <div className={styles['step-indicator']}>
            {steps.map((label, i) => {
              const sNum = i + 1;
              return (
                <div key={sNum} className={`${styles['step-item']} ${step === sNum ? styles.active : ''} ${step > sNum ? styles.completed : ''}`}>
                  <div className={styles['step-circle']}>
                    {step > sNum ? <FaCheckCircle /> : sNum}
                  </div>
                  <span className={styles['step-label']}>{label}</span>
                </div>
              );
            })}
            <div className={styles['progress-bar']}>
              <div className={styles['progress-fill']} style={{ width: progressWidth }}></div>
            </div>
          </div>

          <div className={styles['form-container']}>
            {/* Step 1: Personal */}
            {step === 1 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaUser /> Personal Information</h2>
                <div className={styles['form-grid']}>
                  <div className={styles['form-group']}>
                    <label>First Name *</label>
                    <input name="firstName" value={formData.firstName} onChange={handleChange}
                      className={errors.firstName ? styles.error : ''} />
                    {errors.firstName && <span className={styles['error-msg']}>{errors.firstName}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Last Name *</label>
                    <input name="lastName" value={formData.lastName} onChange={handleChange}
                      className={errors.lastName ? styles.error : ''} />
                    {errors.lastName && <span className={styles['error-msg']}>{errors.lastName}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Date of Birth</label>
                    <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} />
                  </div>
                  <div className={styles['form-group']}>
                    <label>Gender</label>
                    <select name="gender" value={formData.gender} onChange={handleChange}>
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className={styles['form-group']}>
                    <label>Nationality</label>
                    <input name="nationality" value={formData.nationality} onChange={handleChange} />
                  </div>
                  <div className={styles['form-group']}>
                    <label>Status</label>
                    <select name="status" value={formData.status} onChange={handleChange}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="on-leave">On Leave</option>
                      <option value="graduated">Graduated</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Contact */}
            {step === 2 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaEnvelope /> Contact Information</h2>
                <div className={styles['form-grid']}>
                  <div className={styles['form-group']}>
                    <label>Email Address *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange}
                      className={errors.email ? styles.error : ''} />
                    {errors.email && <span className={styles['error-msg']}>{errors.email}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Phone Number</label>
                    <input name="phone" value={formData.phone} onChange={handleChange} />
                  </div>
                  <div className={`${styles['form-group']} ${styles['full-width']}`}>
                    <label>Address</label>
                    <input name="address" value={formData.address} onChange={handleChange} />
                  </div>
                  <div className={styles['form-group']}>
                    <label>City</label>
                    <input name="city" value={formData.city} onChange={handleChange} />
                  </div>
                  <div className={styles['form-group']}>
                    <label>ZIP Code</label>
                    <input name="zipCode" value={formData.zipCode} onChange={handleChange} />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Academic */}
            {step === 3 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaUniversity /> Academic Information</h2>
                <div className={styles['form-grid']}>
                  <div className={styles['form-group']}>
                    <label>Student ID *</label>
                    <input name="studentId" value={formData.studentId} onChange={handleChange}
                      className={errors.studentId ? styles.error : ''} />
                    {errors.studentId && <span className={styles['error-msg']}>{errors.studentId}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Faculty *</label>
                    <input name="faculty" value={formData.faculty} onChange={handleChange}
                      className={errors.faculty ? styles.error : ''} />
                    {errors.faculty && <span className={styles['error-msg']}>{errors.faculty}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Department *</label>
                    <input name="department" value={formData.department} onChange={handleChange}
                      className={errors.department ? styles.error : ''} />
                    {errors.department && <span className={styles['error-msg']}>{errors.department}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Semester</label>
                    <select name="semester" value={formData.semester} onChange={handleChange}>
                      <option value="">Select semester</option>
                      {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                    </select>
                  </div>
                  <div className={styles['form-group']}>
                    <label>Enrollment Year</label>
                    <input name="enrollmentYear" value={formData.enrollmentYear} onChange={handleChange} />
                  </div>
                  <div className={styles['form-group']}>
                    <label>Previous GPA</label>
                    <input type="number" step="0.01" min="0" max="4" name="previousGPA" value={formData.previousGPA} onChange={handleChange} />
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Courses */}
            {step === 4 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaBook /> Course Registration</h2>
                <p style={{ color: '#6b7280', marginBottom: '16px' }}>
                  Search and add courses from the course database. When you select a course, all details will auto-fill.
                </p>

                {fetchError && (
                  <div style={{ 
                    background: '#fee2e2', 
                    border: '1px solid #fecaca', 
                    borderRadius: '6px', 
                    padding: '12px 16px', 
                    marginBottom: '16px',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span>⚠️</span>
                    <span>{fetchError}</span>
                    <button 
                      onClick={fetchAvailableCourses}
                      style={{ marginLeft: 'auto', padding: '4px 8px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Retry
                    </button>
                  </div>
                )}

                <div className={styles['course-add-section']}>
                  <div className={styles['form-grid']}>
                    <div className={`${styles['form-group']} ${styles['full-width']}`} ref={dropdownRef} style={{ position: 'relative' }}>
                      <label>Search Course *</label>
                      <div style={{ position: 'relative' }}>
                        <FaSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                        <input
                          value={courseSearchTerm}
                          onChange={(e) => { handleCourseSearch(e.target.value); setShowCourseDropdown(true); }}
                          onFocus={() => setShowCourseDropdown(true)}
                          placeholder="Search by course name, code, department or lecturer..."
                          style={{ paddingLeft: '36px', width: '100%' }}
                          disabled={loadingCourses}
                        />
                        {loadingCourses && (
                          <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }}>
                            <div style={{ width: '16px', height: '16px', border: '2px solid #e5e7eb', borderTop: '2px solid #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                          </div>
                        )}
                      </div>
                      
                      {showCourseDropdown && filteredCourses.length > 0 && (
                        <div style={{ 
                          position: 'absolute', 
                          top: '100%', 
                          left: 0, 
                          right: 0, 
                          background: 'white', 
                          border: '1px solid #e5e7eb', 
                          borderRadius: '8px', 
                          maxHeight: '300px', 
                          overflowY: 'auto', 
                          zIndex: 1000, 
                          boxShadow: '0 4px 16px rgba(0,0,0,0.12)' 
                        }}>
                          {filteredCourses.map(course => (
                            <div 
                              key={course.id} 
                              onClick={() => handleSelectCourse(course)}
                              style={{ 
                                padding: '12px 16px', 
                                cursor: 'pointer', 
                                borderBottom: '1px solid #f3f4f6',
                                transition: 'background 0.15s'
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                              onMouseLeave={e => e.currentTarget.style.background = 'white'}
                            >
                              <div style={{ fontWeight: '600', color: '#111827' }}>
                                {course.name}
                              </div>
                              <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                                <span style={{ background: '#e0e7ff', color: '#4f46e5', padding: '2px 6px', borderRadius: '4px', marginRight: '8px' }}>
                                  {course.courseId}
                                </span>
                                {course.department} • {course.credits} credits
                              </div>
                              {course.lecturer && (
                                <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                                  Lecturer: {course.lecturer}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {showCourseDropdown && filteredCourses.length === 0 && !loadingCourses && (
                        <div style={{ 
                          position: 'absolute', 
                          top: '100%', 
                          left: 0, 
                          right: 0, 
                          background: 'white', 
                          border: '1px solid #e5e7eb', 
                          borderRadius: '8px', 
                          padding: '16px', 
                          textAlign: 'center', 
                          color: '#6b7280',
                          zIndex: 1000 
                        }}>
                          No courses match your search
                        </div>
                      )}
                    </div>
                    
                    {/* Display auto-filled course details */}
                    {formData.currentCourse.name && (
                      <>
                        <div className={styles['form-group']}>
                          <label>Course Code</label>
                          <input value={formData.currentCourse.courseId} readOnly disabled 
                            style={{ background: '#f3f4f6', cursor: 'not-allowed' }} />
                        </div>
                        <div className={styles['form-group']}>
                          <label>Credits</label>
                          <input value={formData.currentCourse.credits} readOnly disabled 
                            style={{ background: '#f3f4f6', cursor: 'not-allowed' }} />
                        </div>
                        {formData.currentCourse.lecturer && (
                          <div className={styles['form-group']}>
                            <label>Lecturer</label>
                            <input value={formData.currentCourse.lecturer} readOnly disabled 
                              style={{ background: '#f3f4f6', cursor: 'not-allowed' }} />
                          </div>
                        )}
                      </>
                    )}
                    
                    <div className={styles['form-group']}>
                      <label>Semester for this course *</label>
                      <select name="semester" value={formData.currentCourse.semester} onChange={handleCurrentCourseChange} required>
                        <option value="">Select semester</option>
                        {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                      </select>
                    </div>
                    <div className={styles['form-group']}>
                      <label>Enrollment Date</label>
                      <input type="date" name="enrollmentDate" value={formData.currentCourse.enrollmentDate} onChange={handleCurrentCourseChange} />
                    </div>
                  </div>

                  {formData.currentCourse.name && (
                    <div style={{ 
                      background: '#f0fdf4', 
                      border: '1px solid #86efac', 
                      borderRadius: '8px', 
                      padding: '12px 16px', 
                      marginTop: '16px',
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center' 
                    }}>
                      <div>
                        <strong style={{ color: '#166534', fontSize: '16px' }}>
                          {formData.currentCourse.name}
                        </strong>
                        <div style={{ marginTop: '4px' }}>
                          <span style={{ 
                            background: '#15803d', 
                            color: 'white', 
                            padding: '2px 8px', 
                            borderRadius: '4px', 
                            fontSize: '12px',
                            marginRight: '8px'
                          }}>
                            {formData.currentCourse.courseId}
                          </span>
                          <span style={{ color: '#15803d', fontSize: '13px' }}>
                            {formData.currentCourse.credits} credits
                          </span>
                        </div>
                        {formData.currentCourse.department && (
                          <div style={{ fontSize: '12px', color: '#166534', marginTop: '4px' }}>
                            {formData.currentCourse.department}
                            {formData.currentCourse.lecturer && ` • Lecturer: ${formData.currentCourse.lecturer}`}
                          </div>
                        )}
                      </div>
                      <button 
                        type="button" 
                        onClick={handleAddCourse}
                        style={{ 
                          padding: '8px 16px', 
                          background: '#22c55e', 
                          color: 'white', 
                          border: 'none', 
                          borderRadius: '6px', 
                          cursor: 'pointer', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '6px',
                          fontWeight: '500'
                        }}
                      >
                        <FaPlus /> Add Course
                      </button>
                    </div>
                  )}
                </div>

                {formData.courses.length > 0 ? (
                  <div style={{ marginTop: '24px' }}>
                    <h3 style={{ marginBottom: '12px' }}>Current Courses ({formData.courses.length})</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Course', 'Code', 'Credits', 'Semester', 'Enrollment Date', 'Status', 'Grade/Score', 'Actions'].map(h => (
                            <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {formData.courses.map((c, i) => {
                          const statusStyle = getStatusBadge(c.status);
                          return (
                            <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                              <td style={{ padding: '10px 12px', fontWeight: '500' }}>{c.name}</td>
                              <td style={{ padding: '10px 12px' }}>
                                <span style={{ background: '#ede9fe', color: '#6d28d9', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>
                                  {c.courseId}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px', color: '#6b7280' }}>{c.credits || 'N/A'}</td>
                              <td style={{ padding: '10px 12px', color: '#6b7280' }}>Semester {c.semester}</td>
                              <td style={{ padding: '10px 12px', color: '#6b7280' }}>{c.enrollmentDate}</td>
                              <td style={{ padding: '10px 12px' }}>
                                <span style={{ 
                                  background: statusStyle.background, 
                                  color: statusStyle.color, 
                                  padding: '4px 8px', 
                                  borderRadius: '4px', 
                                  fontSize: '12px',
                                  fontWeight: '500'
                                }}>
                                  {c.status?.charAt(0).toUpperCase() + c.status?.slice(1)}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px', color: '#6b7280' }}>
                                {c.grade && c.score ? `${c.grade} (${c.score})` : '-'}
                              </td>
                              <td style={{ padding: '10px 12px', display: 'flex', gap: '8px' }}>
                                {c.status === 'enrolled' && (
                                  <>
                                    <button 
                                      onClick={() => handleCompleteClick(c)}
                                      style={{ background: '#d1fae5', color: '#059669', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}
                                      title="Mark as completed"
                                    >
                                      <FaCheck />
                                    </button>
                                    <button 
                                      onClick={() => handleDropCourse(c)}
                                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}
                                      title="Drop course"
                                    >
                                      <FaTrash />
                                    </button>
                                  </>
                                )}
                                {c.status === 'completed' && (
                                  <span style={{ color: '#059669', fontSize: '13px' }}>✓ Completed</span>
                                )}
                                {c.status === 'dropped' && (
                                  <span style={{ color: '#dc2626', fontSize: '13px' }}>✗ Dropped</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '32px', color: '#9ca3af', background: '#f9fafb', borderRadius: '8px', marginTop: '16px' }}>
                    <FaBook style={{ fontSize: '32px', marginBottom: '8px' }} />
                    <p>No courses added. Search above to add courses.</p>
                  </div>
                )}
              </div>
            )}

            {/* Step 5: Review */}
            {step === 5 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaCheckCircle /> Review Changes</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {[
                    { title: 'Personal', items: [
                      ['Name', `${formData.firstName} ${formData.lastName}`],
                      ['DOB', formData.dateOfBirth || 'N/A'],
                      ['Gender', formData.gender || 'N/A'],
                      ['Nationality', formData.nationality || 'N/A'],
                      ['Status', formData.status],
                    ]},
                    { title: 'Contact', items: [
                      ['Email', formData.email],
                      ['Phone', formData.phone || 'N/A'],
                      ['Address', formData.address || 'N/A'],
                      ['City', formData.city || 'N/A'],
                      ['ZIP', formData.zipCode || 'N/A'],
                    ]},
                    { title: 'Academic', items: [
                      ['Student ID', formData.studentId],
                      ['Faculty', formData.faculty],
                      ['Department', formData.department],
                      ['Semester', formData.semester ? `Semester ${formData.semester}` : 'N/A'],
                      ['Enrollment Year', formData.enrollmentYear],
                      ['GPA', formData.previousGPA || 'N/A'],
                    ]},
                    { title: `Courses (${formData.courses.length})`, items: formData.courses.map(c => [
                      c.name, 
                      `${c.courseId} • Sem ${c.semester} • ${c.status}${c.grade ? ` • ${c.grade} (${c.score})` : ''}`
                    ]) }
                  ].map(section => (
                    <div key={section.title} style={{ background: '#f9fafb', borderRadius: '8px', padding: '16px', border: '1px solid #e5e7eb' }}>
                      <h4 style={{ color: '#374151', marginBottom: '12px', fontWeight: '600' }}>{section.title}</h4>
                      {section.items.map(([label, value]) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
                          <span style={{ color: '#6b7280' }}>{label}</span>
                          <span style={{ color: '#111827', fontWeight: '500', maxWidth: '55%', textAlign: 'right' }}>{value || 'N/A'}</span>
                        </div>
                      ))}
                      {section.items.length === 0 && <p style={{ color: '#9ca3af', fontSize: '13px' }}>No items</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className={styles['form-navigation']}>
              <button type="button" className={styles['btn-secondary']}
                onClick={step === 1 ? () => navigate(`/student/${id}`) : handlePrev}>
                {step === 1 ? <><FaTimes /> Cancel</> : <><FaArrowLeft /> Previous</>}
              </button>
              {step < 5 ? (
                <button type="button" className={styles['btn-primary']} onClick={handleNext}>
                  Next Step →
                </button>
              ) : (
                <button type="button" className={styles['btn-primary']} onClick={handleSubmit} disabled={submitting}>
                  {submitting ? 'Saving...' : <><FaSave /> Save Changes</>}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Complete Course Modal */}
      {showCompleteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000
        }} onClick={() => setShowCompleteModal(false)}>
          <div style={{
            background: 'white',
            padding: '24px',
            borderRadius: '12px',
            width: '400px',
            maxWidth: '90%'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: '16px' }}>Complete Course: {completingCourse?.name}</h3>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '4px' }}>Grade</label>
              <input
                type="text"
                value={completeForm.grade}
                onChange={e => setCompleteForm({ ...completeForm, grade: e.target.value })}
                placeholder="e.g., A, B+, 85%"
                style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }}
              />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '4px' }}>Score / Marks</label>
              <input
                type="number"
                step="0.01"
                value={completeForm.score}
                onChange={e => setCompleteForm({ ...completeForm, score: e.target.value })}
                placeholder="e.g., 85.5"
                style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setShowCompleteModal(false)}
                style={{ padding: '8px 16px', background: '#e5e7eb', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteSubmit}
                style={{ padding: '8px 16px', background: '#10b981', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
};

export default EditStudentWizard;