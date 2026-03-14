import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import { 
  FaArrowLeft, 
  FaBook, 
  FaIdCard, 
  FaUniversity, 
  FaTag, 
  FaChalkboardTeacher,
  FaGraduationCap,
  FaCalendarAlt,
  FaClock,
  FaMapMarkerAlt,
  FaAlignLeft,
  FaToggleOn,
  FaSave,
  FaTimes
} from 'react-icons/fa';
import styles from '../styles/addCourses.module.css';

const API_URL = 'http://localhost:5000/api';

const AddCourse = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    courseId: '',
    name: '',
    description: '',
    department: '',
    category: '',
    lecturer: '',
    credits: '',
    date: '',
    time: '',
    venue: '',
    status: 'active'
  });

  const [errors, setErrors] = useState({});

  // Get token from storage
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.courseId.trim()) newErrors.courseId = 'Course ID is required';
    if (!formData.name.trim()) newErrors.name = 'Course name is required';
    if (!formData.description.trim()) newErrors.description = 'Course description is required';
    if (!formData.department) newErrors.department = 'Department is required';
    if (!formData.category) newErrors.category = 'Category is required';
    if (!formData.lecturer.trim()) newErrors.lecturer = 'Lecturer name is required';
    if (!formData.credits) newErrors.credits = 'Credits are required';
    else if (formData.credits < 1 || formData.credits > 6) newErrors.credits = 'Credits must be between 1 and 6';
    if (!formData.date.trim()) newErrors.date = 'Course days are required';
    if (!formData.time.trim()) newErrors.time = 'Course time is required';
    if (!formData.venue.trim()) newErrors.venue = 'Venue is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission - UPDATED VERSION
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      setLoading(true);
      
      try {
        const token = getToken();
        
        // Ensure all values are strings and not undefined
        const courseData = {
          courseId: String(formData.courseId || ''),
          name: String(formData.name || ''),
          description: String(formData.description || ''),
          department: String(formData.department || ''),
          category: String(formData.category || ''),
          lecturer: String(formData.lecturer || ''),
          credits: parseInt(formData.credits) || 3,
          date: String(formData.date || ''),      // This maps to course_days in backend
          time: String(formData.time || ''),      // This maps to course_time in backend
          venue: String(formData.venue || ''),
          status: String(formData.status || 'active')
        };

        console.log('Sending course data:', courseData); // Debug log

        const response = await axios.post(
          `${API_URL}/courses`,
          courseData,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );

        if (response.data.success) {
          alert('Course added successfully!');
          navigate('/courses');
        }
      } catch (error) {
        console.error('Error adding course:', error);
        
        if (error.response?.status === 401) {
          alert('Session expired. Please login again.');
          navigate('/login');
        } else if (error.response?.data?.message) {
          alert(error.response.data.message);
        } else {
          alert('Failed to add course. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    }
  };

  // Handle cancel
  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/courses');
    }
  };

  return (
    <> 
      <Header />
      <div className={styles['addCourse-page']}>
        {/* Single White Container - Everything inside */}
        <div className={styles['white-container']}>
          {/* Header with back button */}
          <div className={styles['header-section']}>
            <button className={styles['back-btn']} onClick={() => navigate('/courses')}>
              <FaArrowLeft /> Back to Courses
            </button>
            <h1 className={styles['page-title']}>Add New Course</h1>
            <div className={styles['header-spacer']}></div>
          </div>

          {/* Course Title Section - Live Preview */}
          <div className={styles['course-title-section']}>
            <div className={styles['course-id-badge-large']}>
              {formData.courseId || 'NEW COURSE'}
            </div>
            <h1 className={styles['course-title']}>
              {formData.name || 'Enter Course Name'}
            </h1>
            <div className={styles['title-meta']}>
              <span className={styles['course-department-badge']}>
                {formData.department || 'Department'}
              </span>
              <span className={`${styles['course-status-badge']} ${styles[`status-${formData.status}`]}`}>
                {formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
              </span>
            </div>
          </div>

          {/* Form Container */}
          <form onSubmit={handleSubmit}>
            {/* Course Information Card */}
            <div className={styles['course-description-card']}>
              <h2 className={styles['section-title']}>
                <span className={styles['section-icon']}>📋</span>
                Course Information
              </h2>

              <div className={styles['details-grid']}>
                {/* Course ID */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaIdCard className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Course ID *</span>
                    <input
                      type="text"
                      name="courseId"
                      value={formData.courseId}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.courseId ? styles['error'] : ''}`}
                      placeholder="e.g., CS101"
                      disabled={loading}
                    />
                    {errors.courseId && <span className={styles['error-message']}>{errors.courseId}</span>}
                  </div>
                </div>

                {/* Course Name */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaBook className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Course Name *</span>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.name ? styles['error'] : ''}`}
                      placeholder="e.g., Introduction to Computer Science"
                      disabled={loading}
                    />
                    {errors.name && <span className={styles['error-message']}>{errors.name}</span>}
                  </div>
                </div>

                {/* Department */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaUniversity className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Department *</span>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      className={`${styles['form-select']} ${errors.department ? styles['error'] : ''}`}
                      disabled={loading}
                    >
                      <option value="">Select Department</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Biology">Biology</option>
                      <option value="Engineering">Engineering</option>
                      <option value="Business">Business</option>
                      <option value="Economics">Economics</option>
                      <option value="English">English</option>
                      <option value="History">History</option>
                      <option value="Psychology">Psychology</option>
                    </select>
                    {errors.department && <span className={styles['error-message']}>{errors.department}</span>}
                  </div>
                </div>

                {/* Category */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaTag className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Category *</span>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className={`${styles['form-select']} ${errors.category ? styles['error'] : ''}`}
                      disabled={loading}
                    >
                      <option value="">Select Category</option>
                      <option value="Programming">Programming</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Science">Science</option>
                      <option value="Engineering">Engineering</option>
                      <option value="Business">Business</option>
                      <option value="Humanities">Humanities</option>
                      <option value="Social Sciences">Social Sciences</option>
                      <option value="Arts">Arts</option>
                      <option value="Languages">Languages</option>
                    </select>
                    {errors.category && <span className={styles['error-message']}>{errors.category}</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* Course Details Card */}
            <div className={styles['course-details-card']}>
              <h2 className={styles['section-title']}>
                <span className={styles['section-icon']}>⚙️</span>
                Course Details
              </h2>

              <div className={styles['details-grid']}>
                {/* Lecturer */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaChalkboardTeacher className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Lecturer *</span>
                    <input
                      type="text"
                      name="lecturer"
                      value={formData.lecturer}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.lecturer ? styles['error'] : ''}`}
                      placeholder="e.g., Dr. Sarah Johnson"
                      disabled={loading}
                    />
                    {errors.lecturer && <span className={styles['error-message']}>{errors.lecturer}</span>}
                  </div>
                </div>

                {/* Credits */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaGraduationCap className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Credits *</span>
                    <input
                      type="number"
                      name="credits"
                      value={formData.credits}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.credits ? styles['error'] : ''}`}
                      min="1"
                      max="6"
                      placeholder="3"
                      disabled={loading}
                    />
                    {errors.credits && <span className={styles['error-message']}>{errors.credits}</span>}
                  </div>
                </div>

                {/* Course Days */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaCalendarAlt className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Course Days *</span>
                    <input
                      type="text"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.date ? styles['error'] : ''}`}
                      placeholder="e.g., Mon, Wed"
                      disabled={loading}
                    />
                    {errors.date && <span className={styles['error-message']}>{errors.date}</span>}
                  </div>
                </div>

                {/* Course Time */}
                <div className={styles['detail-item']}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaClock className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Course Time *</span>
                    <input
                      type="text"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.time ? styles['error'] : ''}`}
                      placeholder="e.g., 10:00 AM - 11:30 AM"
                      disabled={loading}
                    />
                    {errors.time && <span className={styles['error-message']}>{errors.time}</span>}
                  </div>
                </div>

                {/* Venue */}
                <div className={`${styles['detail-item']} ${styles['full-width']}`}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaMapMarkerAlt className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Venue *</span>
                    <input
                      type="text"
                      name="venue"
                      value={formData.venue}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.venue ? styles['error'] : ''}`}
                      placeholder="e.g., Room 301, CS Building"
                      disabled={loading}
                    />
                    {errors.venue && <span className={styles['error-message']}>{errors.venue}</span>}
                  </div>
                </div>

                {/* Status */}
                <div className={`${styles['detail-item']} ${styles['full-width']}`}>
                  <div className={styles['detail-icon-wrapper']}>
                    <FaToggleOn className={styles['detail-icon']} />
                  </div>
                  <div className={styles['detail-content']}>
                    <span className={styles['detail-label']}>Status</span>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className={styles['form-select']}
                      disabled={loading}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Description Card */}
            <div className={styles['course-description-card']}>
              <h2 className={styles['section-title']}>
                <span className={styles['section-icon']}>📄</span>
                Course Description
              </h2>
              
              <div className={`${styles['detail-item']} ${styles['full-width']}`} style={{ padding: '0', border: 'none' }}>
                <div className={styles['detail-icon-wrapper']} style={{ marginRight: '1rem' }}>
                  <FaAlignLeft className={styles['detail-icon']} />
                </div>
                <div className={styles['detail-content']}>
                  <span className={styles['detail-label']}>Description *</span>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    className={`${styles['description-textarea']} ${errors.description ? styles['error'] : ''}`}
                    placeholder="Enter detailed course description..."
                    rows="6"
                    disabled={loading}
                  />
                  {errors.description && <span className={styles['error-message']}>{errors.description}</span>}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className={styles['view-course-actions']}>
              <button type="button" className={styles['btn-secondary']} onClick={handleCancel} disabled={loading}>
                <FaTimes /> Cancel
              </button>
              <button type="submit" className={styles['btn-primary']} disabled={loading}>
                {loading ? 'Adding...' : <><FaSave /> Add Course</>}
              </button>
            </div>
          </form>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AddCourse;