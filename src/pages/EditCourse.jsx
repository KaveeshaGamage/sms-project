import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import styles from '../styles/editCourse.module.css';

const API_URL = 'http://localhost:5000/api';

const EditCourse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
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

  // Fetch course data from API
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const token = getToken();
        const response = await axios.get(`${API_URL}/courses/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (response.data.success) {
          const course = response.data.course;
          setFormData({
            courseId: course.courseId || '',
            name: course.name || '',
            description: course.description || '',
            department: course.department || '',
            category: course.category || '',
            lecturer: course.lecturer || '',
            credits: course.credits || '',
            date: course.date || '',
            time: course.time || '',
            venue: course.venue || '',
            status: course.status || 'active'
          });
        }
      } catch (error) {
        console.error('Error fetching course:', error);
        if (error.response?.status === 401) {
          alert('Session expired. Please login again.');
          navigate('/login');
        } else if (error.response?.status === 404) {
          alert('Course not found!');
          navigate('/courses');
        } else {
          alert('Failed to fetch course data.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [id, navigate]);

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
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

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      setSubmitting(true);
      
      try {
        const token = getToken();
        
        const response = await axios.put(
          `${API_URL}/courses/${id}`,
          {
            courseId: formData.courseId,
            name: formData.name,
            description: formData.description,
            department: formData.department,
            category: formData.category,
            lecturer: formData.lecturer,
            credits: parseInt(formData.credits),
            date: formData.date,
            time: formData.time,
            venue: formData.venue,
            status: formData.status
          },
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );

        if (response.data.success) {
          alert('Course updated successfully!');
          navigate(`/course/${id}`);
        }
      } catch (error) {
        console.error('Error updating course:', error);
        
        if (error.response?.status === 401) {
          alert('Session expired. Please login again.');
          navigate('/login');
        } else if (error.response?.data?.message) {
          alert(error.response.data.message);
        } else {
          alert('Failed to update course. Please try again.');
        }
      } finally {
        setSubmitting(false);
      }
    }
  };

  // Handle cancel
  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate(`/course/${id}`);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles['edit-course-page']}>
          <div className={styles['loading-container']}>
            <div className={styles['loading-spinner']}></div>
            <p className={styles['loading-text']}>Loading course data...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles['edit-course-page']}>
        <div className={styles['content-wrapper']}>
          <div className={styles['edit-course-container']}>
            <div className={styles['edit-course-header']}>
              <button className={styles['back-btn']} onClick={() => navigate(`/course/${id}`)}>
                ← Back to Course
              </button>
            </div>

            <div className={styles['form-container']}>
              <div className={styles['form-header']}>
                <div className={styles['header-content']}>
                  <h1 className={styles['form-title']}>Edit Course</h1>
                  <div className={styles['course-badge']}>{formData.courseId}</div>
                </div>
                <p className={styles['form-subtitle']}>Update the course information below</p>
              </div>

              <form onSubmit={handleSubmit} className={styles['course-form']}>
                <div className={styles['form-row']}>
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Course ID <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="text"
                      name="courseId"
                      value={formData.courseId}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.courseId ? styles['error'] : ''}`}
                      placeholder="e.g., CS101"
                      disabled={submitting}
                    />
                    {errors.courseId && <span className={styles['error-message']}>{errors.courseId}</span>}
                  </div>
                  
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Course Name <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.name ? styles['error'] : ''}`}
                      placeholder="e.g., Introduction to Computer Science"
                      disabled={submitting}
                    />
                    {errors.name && <span className={styles['error-message']}>{errors.name}</span>}
                  </div>
                </div>

                <div className={styles['form-row']}>
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Department <span className={styles['required']}>*</span>
                    </label>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      className={`${styles['form-select']} ${errors.department ? styles['error'] : ''}`}
                      disabled={submitting}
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
                  
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Category <span className={styles['required']}>*</span>
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className={`${styles['form-select']} ${errors.category ? styles['error'] : ''}`}
                      disabled={submitting}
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

                <div className={styles['form-row']}>
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Lecturer Name <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="text"
                      name="lecturer"
                      value={formData.lecturer}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.lecturer ? styles['error'] : ''}`}
                      placeholder="e.g., Dr. Sarah Johnson"
                      disabled={submitting}
                    />
                    {errors.lecturer && <span className={styles['error-message']}>{errors.lecturer}</span>}
                  </div>
                  
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Credits <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="number"
                      name="credits"
                      value={formData.credits}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.credits ? styles['error'] : ''}`}
                      min="1"
                      max="6"
                      placeholder="3"
                      disabled={submitting}
                    />
                    {errors.credits && <span className={styles['error-message']}>{errors.credits}</span>}
                  </div>
                </div>

                <div className={styles['form-row']}>
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Course Days <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="text"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.date ? styles['error'] : ''}`}
                      placeholder="e.g., Mon, Wed"
                      disabled={submitting}
                    />
                    {errors.date && <span className={styles['error-message']}>{errors.date}</span>}
                  </div>
                  
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>
                      Course Time <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="text"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.time ? styles['error'] : ''}`}
                      placeholder="e.g., 10:00 AM - 11:30 AM"
                      disabled={submitting}
                    />
                    {errors.time && <span className={styles['error-message']}>{errors.time}</span>}
                  </div>
                </div>

                <div className={styles['form-row']}>
                  <div className={styles['form-group'] + ' ' + styles['full-width']}>
                    <label className={styles['form-label']}>
                      Venue <span className={styles['required']}>*</span>
                    </label>
                    <input
                      type="text"
                      name="venue"
                      value={formData.venue}
                      onChange={handleInputChange}
                      className={`${styles['form-input']} ${errors.venue ? styles['error'] : ''}`}
                      placeholder="e.g., Room 301, CS Building"
                      disabled={submitting}
                    />
                    {errors.venue && <span className={styles['error-message']}>{errors.venue}</span>}
                  </div>
                </div>

                <div className={styles['form-row']}>
                  <div className={styles['form-group'] + ' ' + styles['full-width']}>
                    <label className={styles['form-label']}>
                      Course Description <span className={styles['required']}>*</span>
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      className={`${styles['form-textarea']} ${errors.description ? styles['error'] : ''}`}
                      placeholder="Enter detailed course description..."
                      rows="5"
                      disabled={submitting}
                    />
                    {errors.description && <span className={styles['error-message']}>{errors.description}</span>}
                  </div>
                </div>

                <div className={styles['form-row']}>
                  <div className={styles['form-group']}>
                    <label className={styles['form-label']}>Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className={styles['form-select']}
                      disabled={submitting}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div className={styles['form-actions']}>
                  <button type="button" className={styles['btn-secondary']} onClick={handleCancel} disabled={submitting}>
                    Cancel
                  </button>
                  <button type="submit" className={styles['btn-primary']} disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default EditCourse;