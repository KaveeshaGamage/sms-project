USE student_db;

-- Students table
CREATE TABLE IF NOT EXISTS students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id VARCHAR(50) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender ENUM('male', 'female', 'other'),
    nationality VARCHAR(100),
    address TEXT,
    city VARCHAR(100),
    zip_code VARCHAR(20),
    faculty VARCHAR(255),
    department VARCHAR(255),
    semester INT,
    enrollment_year INT,
    previous_gpa DECIMAL(3,2),
    status ENUM('active', 'inactive', 'on-leave', 'graduated') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_student_id (student_id),
    INDEX idx_email (email),
    INDEX idx_department (department),
    INDEX idx_status (status)
);

-- Student-Course junction table (references courses in course_db via course_id)
CREATE TABLE IF NOT EXISTS student_courses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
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
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    INDEX idx_student (student_id),
    INDEX idx_course (course_id),
    INDEX idx_status (status),
    UNIQUE KEY unique_enrollment (student_id, course_id, semester, enrollment_year)
);

-- Insert sample students
INSERT INTO students (student_id, first_name, last_name, email, phone, date_of_birth, gender, nationality, address, city, zip_code, faculty, department, semester, enrollment_year, previous_gpa, status) VALUES
('D/CS/23/001', 'John', 'Doe', 'john.doe@kdu.lk', '0771234567', '2000-05-15', 'male', 'Sri Lankan', '123 Main St', 'Colombo', '00100', 'Faculty of Computing', 'Computer Science', 3, 2023, 3.5, 'active'),
('D/CS/23/002', 'Jane', 'Smith', 'jane.smith@kdu.lk', '0772345678', '2001-08-22', 'female', 'Sri Lankan', '456 Park Ave', 'Kandy', '20000', 'Faculty of Computing', 'Computer Science', 3, 2023, 3.8, 'active'),
('D/MATH/23/001', 'Michael', 'Johnson', 'michael.j@kdu.lk', '0773456789', '2000-11-10', 'male', 'Sri Lankan', '789 Lake Rd', 'Galle', '80000', 'Faculty of Science', 'Mathematics', 3, 2023, 3.2, 'active');USE student_db;

-- Students table
CREATE TABLE IF NOT EXISTS students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id VARCHAR(50) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender ENUM('male', 'female', 'other'),
    nationality VARCHAR(100),
    address TEXT,
    city VARCHAR(100),
    zip_code VARCHAR(20),
    faculty VARCHAR(255),
    department VARCHAR(255),
    semester INT,
    enrollment_year INT,
    previous_gpa DECIMAL(3,2),
    status ENUM('active', 'inactive', 'on-leave', 'graduated') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_student_id (student_id),
    INDEX idx_email (email),
    INDEX idx_department (department),
    INDEX idx_status (status)
);

-- Student-Course junction table (references courses in course_db via course_id)
CREATE TABLE IF NOT EXISTS student_courses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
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
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    INDEX idx_student (student_id),
    INDEX idx_course (course_id),
    INDEX idx_status (status),
    UNIQUE KEY unique_enrollment (student_id, course_id, semester, enrollment_year)
);

-- Insert sample students
INSERT INTO students (student_id, first_name, last_name, email, phone, date_of_birth, gender, nationality, address, city, zip_code, faculty, department, semester, enrollment_year, previous_gpa, status) VALUES
('D/CS/23/001', 'John', 'Doe', 'john.doe@kdu.lk', '0771234567', '2000-05-15', 'male', 'Sri Lankan', '123 Main St', 'Colombo', '00100', 'Faculty of Computing', 'Computer Science', 3, 2023, 3.5, 'active'),
('D/CS/23/002', 'Jane', 'Smith', 'jane.smith@kdu.lk', '0772345678', '2001-08-22', 'female', 'Sri Lankan', '456 Park Ave', 'Kandy', '20000', 'Faculty of Computing', 'Computer Science', 3, 2023, 3.8, 'active'),
('D/MATH/23/001', 'Michael', 'Johnson', 'michael.j@kdu.lk', '0773456789', '2000-11-10', 'male', 'Sri Lankan', '789 Lake Rd', 'Galle', '80000', 'Faculty of Science', 'Mathematics', 3, 2023, 3.2, 'active');