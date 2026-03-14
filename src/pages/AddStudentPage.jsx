// frontend/src/pages/AddStudent.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaArrowLeft, FaUser, FaIdCard, FaEnvelope, FaPhone, FaMapMarkerAlt,
  FaUniversity, FaGraduationCap, FaCalendarAlt, FaVenusMars, FaFlag,
  FaBook, FaTag, FaToggleOn, FaSave, FaTimes, FaPlus, FaTrash,
  FaCheckCircle, FaSearch, FaMagic
} from 'react-icons/fa';
import styles from '../styles/addStudent.module.css';

const API_URL = 'http://localhost:5000/api';

const AddStudent = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState({});
  const [progressWidth, setProgressWidth] = useState('0%');
  const [availableCourses, setAvailableCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [showCourseDropdown, setShowCourseDropdown] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [loadingCourses, setLoadingCourses] = useState(false);
  const dropdownRef = useRef(null);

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
    setProgressWidth(`${((currentStep - 1) / 4) * 100}%`);
  }, [currentStep]);

  useEffect(() => {
    fetchAvailableCourses();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowCourseDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchAvailableCourses = async () => {
    setLoadingCourses(true);
    try {
      const token = getToken();
      const response = await axios.get(`${API_URL}/students/courses/available`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('Courses from course_db:', response.data);
      
      if (response.data.success) {
        setAvailableCourses(response.data.courses || []);
        setFilteredCourses(response.data.courses || []);
      } else {
        console.error('Failed to fetch courses:', response.data.message);
      }
    } catch (err) {
      console.error('Failed to fetch courses:', err);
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
      c.name.toLowerCase().includes(term.toLowerCase()) ||
      (c.courseId || '').toLowerCase().includes(term.toLowerCase()) ||
      (c.department || '').toLowerCase().includes(term.toLowerCase()) ||
      (c.lecturer || '').toLowerCase().includes(term.toLowerCase())
    );
    setFilteredCourses(filtered);
  };

  const handleSelectCourse = (course) => {
    console.log('Selected course from course_db:', course);
    
    // Auto-fill all course details when selected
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
      alert('Please select a course from the dropdown.');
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

  const handleRemoveCourse = (idx) => {
    setFormData(prev => ({ ...prev, courses: prev.courses.filter((_, i) => i !== idx) }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleCurrentCourseChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      currentCourse: { ...prev.currentCourse, [name]: value }
    }));
  };

  const generateStudentId = () => {
    const year = new Date().getFullYear().toString().slice(-2);
    const deptCode = formData.department ? formData.department.replace(/[^A-Z]/g, '').substring(0, 3).toUpperCase() || 'XXX' : 'XXX';
    const random = Math.floor(1 + Math.random() * 9999).toString().padStart(4, '0');
    const generatedId = `D/${deptCode}/${year}/${random}`;
    setFormData(prev => ({ ...prev, studentId: generatedId }));
  };

  const validateStep = (step) => {
    const newErrors = {};
    if (step === 1) {
      if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
      if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    }
    if (step === 2) {
      if (!formData.email.trim()) newErrors.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
    }
    if (step === 3) {
      if (!formData.studentId.trim()) newErrors.studentId = 'Student ID is required';
      if (!formData.faculty.trim()) newErrors.faculty = 'Faculty is required';
      if (!formData.department.trim()) newErrors.department = 'Department is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCompletedSteps(prev => ({ ...prev, [currentStep]: true }));
      setCurrentStep(prev => Math.min(prev + 1, 5));
    }
  };

  const handlePrev = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;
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
          enrollmentDate: c.enrollmentDate,
          status: c.status || 'enrolled'
        }))
      };

      const response = await axios.post(`${API_URL}/students`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        alert('Student created successfully!');
        navigate('/students');
      } else {
        alert(response.data.message || 'Failed to create student');
      }
    } catch (err) {
      console.error('Submit error:', err);
      alert(err.response?.data?.message || 'Failed to create student. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = ['Personal', 'Contact', 'Academic', 'Courses', 'Review'];

  const renderStepIndicator = () => (
    <div className={styles['step-indicator']}>
      {steps.map((label, i) => {
        const stepNum = i + 1;
        const isActive = currentStep === stepNum;
        const isDone = completedSteps[stepNum];
        return (
          <div key={stepNum} className={`${styles['step-item']} ${isActive ? styles['active'] : ''} ${isDone ? styles['completed'] : ''}`}>
            <div className={styles['step-circle']}>
              {isDone ? <FaCheckCircle /> : stepNum}
            </div>
            <span className={styles['step-label']}>{label}</span>
          </div>
        );
      })}
      <div className={styles['progress-bar']}>
        <div className={styles['progress-fill']} style={{ width: progressWidth }}></div>
      </div>
    </div>
  );

  return (
    <>
      <Header />
      <div className={styles['addStudent-page']}>
        <div className={styles['white-container']}>
          <div className={styles['header-section']}>
            <button className={styles['back-btn']} onClick={() => navigate('/students')}>
              <FaArrowLeft /> Back to Students
            </button>
            <h1 className={styles['page-title']}>Add New Student</h1>
            <div></div>
          </div>

          {renderStepIndicator()}

          <div className={styles['form-container']}>
            {/* Step 1: Personal Info */}
            {currentStep === 1 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaUser /> Personal Information</h2>
                <div className={styles['form-grid']}>
                  <div className={styles['form-group']}>
                    <label>First Name *</label>
                    <input name="firstName" value={formData.firstName} onChange={handleChange}
                      placeholder="First name" className={errors.firstName ? styles.error : ''} />
                    {errors.firstName && <span className={styles['error-msg']}>{errors.firstName}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Last Name *</label>
                    <input name="lastName" value={formData.lastName} onChange={handleChange}
                      placeholder="Last name" className={errors.lastName ? styles.error : ''} />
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
                    <input name="nationality" value={formData.nationality} onChange={handleChange} placeholder="e.g., Sri Lankan" />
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
            {currentStep === 2 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaEnvelope /> Contact Information</h2>
                <div className={styles['form-grid']}>
                  <div className={styles['form-group']}>
                    <label>Email Address *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange}
                      placeholder="student@kdu.lk" className={errors.email ? styles.error : ''} />
                    {errors.email && <span className={styles['error-msg']}>{errors.email}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Phone Number</label>
                    <input name="phone" value={formData.phone} onChange={handleChange} placeholder="0771234567" />
                  </div>
                  <div className={`${styles['form-group']} ${styles['full-width']}`}>
                    <label>Address</label>
                    <input name="address" value={formData.address} onChange={handleChange} placeholder="Street address" />
                  </div>
                  <div className={styles['form-group']}>
                    <label>City</label>
                    <input name="city" value={formData.city} onChange={handleChange} placeholder="City" />
                  </div>
                  <div className={styles['form-group']}>
                    <label>ZIP Code</label>
                    <input name="zipCode" value={formData.zipCode} onChange={handleChange} placeholder="ZIP" />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Academic */}
            {currentStep === 3 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaUniversity /> Academic Information</h2>
                <div className={styles['form-grid']}>
                  <div className={styles['form-group']}>
                    <label>Student ID *</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input name="studentId" value={formData.studentId} onChange={handleChange}
                        placeholder="D/CS/24/0001" className={errors.studentId ? styles.error : ''}
                        style={{ flex: 1 }} />
                      <button type="button" onClick={generateStudentId}
                        style={{ padding: '8px 12px', background: '#6366f1', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                        <FaMagic /> Generate
                      </button>
                    </div>
                    {errors.studentId && <span className={styles['error-msg']}>{errors.studentId}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Faculty *</label>
                    <input name="faculty" value={formData.faculty} onChange={handleChange}
                      placeholder="e.g., Faculty of Computing" className={errors.faculty ? styles.error : ''} />
                    {errors.faculty && <span className={styles['error-msg']}>{errors.faculty}</span>}
                  </div>
                  <div className={styles['form-group']}>
                    <label>Department *</label>
                    <input name="department" value={formData.department} onChange={handleChange}
                      placeholder="e.g., Department of Computing" className={errors.department ? styles.error : ''} />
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
                    <input name="enrollmentYear" value={formData.enrollmentYear} onChange={handleChange} placeholder="2024" />
                  </div>
                  <div className={styles['form-group']}>
                    <label>Previous GPA</label>
                    <input type="number" step="0.01" min="0" max="4" name="previousGPA"
                      value={formData.previousGPA} onChange={handleChange} placeholder="3.50" />
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Courses */}
            {currentStep === 4 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaBook /> Course Registration</h2>
                <p style={{ color: '#6b7280', marginBottom: '16px' }}>
                  Search and add courses from the course database. When you select a course, all details will auto-fill.
                </p>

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
                      
                      {showCourseDropdown && (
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
                          {filteredCourses.length === 0 ? (
                            <div style={{ padding: '16px', color: '#6b7280', textAlign: 'center' }}>
                              No courses found in course database
                            </div>
                          ) : filteredCourses.map(course => (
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

                {formData.courses.length > 0 && (
                  <div style={{ marginTop: '24px' }}>
                    <h3 style={{ marginBottom: '12px', color: '#374151' }}>Added Courses ({formData.courses.length})</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>Course</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>Code</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>Credits</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>Semester</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>Enrollment Date</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.courses.map((c, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '10px 12px', fontWeight: '500' }}>{c.name}</td>
                            <td style={{ padding: '10px 12px' }}>
                              <span style={{ background: '#ede9fe', color: '#6d28d9', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>
                                {c.courseId}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px', color: '#6b7280' }}>{c.credits}</td>
                            <td style={{ padding: '10px 12px', color: '#6b7280' }}>Semester {c.semester}</td>
                            <td style={{ padding: '10px 12px', color: '#6b7280' }}>{c.enrollmentDate}</td>
                            <td style={{ padding: '10px 12px' }}>
                              <button onClick={() => handleRemoveCourse(i)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>
                                <FaTrash />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {formData.courses.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px', color: '#9ca3af', background: '#f9fafb', borderRadius: '8px', marginTop: '16px' }}>
                    <FaBook style={{ fontSize: '32px', marginBottom: '8px' }} />
                    <p>No courses added yet. Search and add courses from the course database above.</p>
                  </div>
                )}
              </div>
            )}

            {/* Step 5: Review */}
            {currentStep === 5 && (
              <div className={styles['step-content']}>
                <h2 className={styles['step-title']}><FaCheckCircle /> Review & Submit</h2>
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
                      ['Previous GPA', formData.previousGPA || 'N/A'],
                    ]},
                    { title: `Courses (${formData.courses.length})`, items: formData.courses.map(c => [c.name, `${c.courseId} • Sem ${c.semester} • ${c.enrollmentDate}`]) }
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

            {/* Navigation Buttons */}
            <div className={styles['form-navigation']}>
              <button type="button" className={styles['btn-secondary']} onClick={currentStep === 1 ? () => navigate('/students') : handlePrev}>
                {currentStep === 1 ? <><FaTimes /> Cancel</> : <><FaArrowLeft /> Previous</>}
              </button>
              {currentStep < 5 ? (
                <button type="button" className={styles['btn-primary']} onClick={handleNext}>
                  Next Step →
                </button>
              ) : (
                <button type="button" className={styles['btn-primary']} onClick={handleSubmit} disabled={submitting}>
                  {submitting ? 'Saving...' : <><FaSave /> Create Student</>}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AddStudent;