USE history_db;

-- Course history table (for complete historical tracking)
CREATE TABLE IF NOT EXISTS course_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    student_email VARCHAR(255),
    course_id INT NOT NULL,
    course_code VARCHAR(50) NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    credits INT,
    semester INT,
    enrollment_year YEAR,
    enrollment_date DATE,
    status ENUM('enrolled', 'completed', 'dropped') DEFAULT 'enrolled',
   
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_student (student_id),
    INDEX idx_course (course_code),
    INDEX idx_status (status),
    INDEX idx_year (enrollment_year)
);

-- Student enrollment summary
CREATE TABLE IF NOT EXISTS student_summary (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT UNIQUE NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    student_email VARCHAR(255),
    total_courses INT DEFAULT 0,
    completed_courses INT DEFAULT 0,
    current_courses INT DEFAULT 0,
    dropped_courses INT DEFAULT 0,
    total_credits INT DEFAULT 0,
    completed_credits INT DEFAULT 0,
    current_credits INT DEFAULT 0,
    gpa DECIMAL(3,2),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_student (student_id)
);