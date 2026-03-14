USE course_db;

-- Courses table
CREATE TABLE IF NOT EXISTS courses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    course_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    department VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    lecturer VARCHAR(255),
    credits INT CHECK (credits BETWEEN 1 AND 6),
    course_days VARCHAR(100),
    course_time VARCHAR(100),
    venue VARCHAR(255),
    status ENUM('active', 'inactive', 'archived') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_course_id (course_id),
    INDEX idx_department (department),
    INDEX idx_category (category)
);

-- Insert sample courses
INSERT INTO courses (course_id, name, description, department, category, lecturer, credits, course_days, course_time, venue, status) VALUES
('CS101', 'Introduction to Computer Science', 'Fundamental concepts of programming and computer science', 'Computer Science', 'Programming', 'Dr. Sarah Johnson', 3, 'Mon, Wed', '10:00 AM - 11:30 AM', 'Room 101, CS Building', 'active'),
('CS201', 'Data Structures and Algorithms', 'Advanced data structures and algorithm analysis', 'Computer Science', 'Programming', 'Prof. Michael Chen', 4, 'Tue, Thu', '2:00 PM - 3:30 PM', 'Room 205, CS Building', 'active'),
('MATH101', 'Calculus I', 'Limits, derivatives, and integrals', 'Mathematics', 'Mathematics', 'Dr. Emily Williams', 3, 'Mon, Wed, Fri', '9:00 AM - 10:00 AM', 'Room 302, Science Building', 'active'),
('PHY101', 'Physics Fundamentals', 'Mechanics and thermodynamics', 'Physics', 'Science', 'Dr. Robert Brown', 4, 'Tue, Thu', '11:00 AM - 12:30 PM', 'Lab 101, Physics Building', 'active'),
('ENG101', 'Engineering Mathematics', 'Mathematical methods for engineers', 'Engineering', 'Engineering', 'Prof. David Lee', 3, 'Wed, Fri', '1:00 PM - 2:30 PM', 'Room 401, Engineering Building', 'active');