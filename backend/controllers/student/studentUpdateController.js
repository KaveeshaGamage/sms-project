// backend/controllers/student/studentUpdateController.js
const StudentBaseController = require('./studentBaseController');

class StudentUpdateController extends StudentBaseController {
    // @desc    Update student
    // @route   PUT /api/students/:id
    // @access  Private (Admin only)
    async update(req, res) {
        try {
            if (!this.checkPermission(req.user)) {
                return this.error(res, null, 'Access denied. Admin only.', 403);
            }

            const { id } = req.params;

            const student = await this.model.findById(id);
            if (!student) {
                return this.error(res, null, 'Student not found', 404);
            }

            console.log('📥 Updating student with data:', JSON.stringify(req.body, null, 2));

            // Validate data (skip studentId check for update)
            const errors = this.validateStudentData(req.body, true);
            if (errors.length > 0) {
                return this.error(res, null, errors.join(', '), 400);
            }

            // Check if email already exists (excluding current student)
            if (req.body.email && req.body.email !== student.email) {
                const existingEmail = await this.model.findByEmail(req.body.email);
                if (existingEmail) {
                    return this.error(res, null, 'Email already exists', 400);
                }
            }

            // Format data for database (exclude studentId)
            const studentData = {
                firstName: req.body.firstName,
                lastName: req.body.lastName,
                dateOfBirth: req.body.dateOfBirth,
                gender: req.body.gender,
                nationality: req.body.nationality,
                email: req.body.email,
                phone: req.body.phone,
                address: req.body.address,
                zipCode: req.body.zipCode,
                city: req.body.city,
                semester: parseInt(req.body.semester) || 1,
                faculty: req.body.faculty,
                department: req.body.department,
                status: req.body.status,
                previousGPA: req.body.previousGPA ? parseFloat(req.body.previousGPA) : null,
                enrollmentYear: parseInt(req.body.enrollmentYear) || new Date().getFullYear()
            };

            // Update student basic info
            const updated = await this.model.update(id, studentData);
            
            if (!updated) {
                return this.error(res, null, 'Failed to update student', 400);
            }

            // Handle courses if provided (from wizard/EditStudentWizard)
            if (req.body.courses && Array.isArray(req.body.courses)) {
                console.log(`📚 Updating ${req.body.courses.length} courses for student`);
                
                // First, clear existing courses
                await this.model.clearStudentCourses(id);
                
                // Then save new courses (if any)
                if (req.body.courses.length > 0) {
                    await this.model.saveStudentCourses(id, req.body.courses);
                }
            }

            // Get updated student with courses
            const updatedStudent = await this.model.findById(id);
            const enrolledCourses = await this.model.getEnrolledCourses(id);
            
            const formattedStudent = this.formatStudentResponse(updatedStudent);
            
            // Add courses to the response
            formattedStudent.courses = enrolledCourses.map(course => ({
                id: course.id,
                name: course.course_name || course.name,
                course_code: course.course_code,
                courseId: course.course_code,
                semester: course.semester,
                credits: course.credits,
                enrollmentDate: course.enrollment_date,
                status: course.status || 'enrolled',
                grade: course.grade || null
            }));

            await this.logActivity('STUDENT_UPDATED', req.user, { 
                studentId: id,
                studentName: `${studentData.firstName} ${studentData.lastName}`,
                coursesCount: req.body.courses?.length || 0
            });

            console.log('✅ Student updated successfully with courses');
            return this.success(res, { 
                student: formattedStudent 
            }, 'Student updated successfully');

        } catch (error) {
            console.error('❌ Error updating student:', error);
            
            // Check for specific database errors
            if (error.code === 'ER_DUP_ENTRY') {
                if (error.message.includes('email')) {
                    return this.error(res, null, 'Email already exists', 400);
                }
            }
            
            return this.error(res, error, 'Failed to update student');
        }
    }

    // @desc    Update student status
    // @route   PATCH /api/students/:id/status
    // @access  Private (Admin only)
    async updateStatus(req, res) {
        try {
            if (!this.checkPermission(req.user)) {
                return this.error(res, null, 'Access denied. Admin only.', 403);
            }

            const { id } = req.params;
            const { status } = req.body;

            if (!status || !['active', 'inactive', 'on-leave', 'graduated'].includes(status)) {
                return this.error(res, null, 'Valid status is required', 400);
            }

            const student = await this.model.findById(id);
            if (!student) {
                return this.error(res, null, 'Student not found', 404);
            }

            const updated = await this.model.update(id, { 
                ...student,
                status 
            });
            
            if (!updated) {
                return this.error(res, null, 'Failed to update status', 400);
            }

            await this.logActivity('STUDENT_STATUS_UPDATED', req.user, { 
                studentId: id,
                newStatus: status 
            });

            return this.success(res, { status }, 'Status updated successfully');

        } catch (error) {
            console.error('❌ Error updating status:', error);
            return this.error(res, error, 'Failed to update status');
        }
    }

    // @desc    Bulk update students
    // @route   POST /api/students/bulk-update
    // @access  Private (Admin only)
    async bulkUpdate(req, res) {
        try {
            if (!this.checkPermission(req.user)) {
                return this.error(res, null, 'Access denied. Admin only.', 403);
            }

            const { studentIds, updateData } = req.body;

            if (!Array.isArray(studentIds) || studentIds.length === 0) {
                return this.error(res, null, 'Student IDs array is required', 400);
            }

            if (!updateData || Object.keys(updateData).length === 0) {
                return this.error(res, null, 'Update data is required', 400);
            }

            const results = {
                successful: [],
                failed: []
            };

            for (const studentId of studentIds) {
                try {
                    const student = await this.model.findById(studentId);
                    if (!student) {
                        throw new Error('Student not found');
                    }

                    // Merge existing data with updates
                    const updatedData = {
                        ...student,
                        ...updateData,
                        semester: updateData.semester ? parseInt(updateData.semester) : student.semester,
                        enrollmentYear: updateData.enrollmentYear ? parseInt(updateData.enrollmentYear) : student.enrollment_year,
                        previousGPA: updateData.previousGPA ? parseFloat(updateData.previousGPA) : student.previous_gpa
                    };

                    const updated = await this.model.update(studentId, updatedData);
                    
                    if (updated) {
                        results.successful.push(studentId);
                    } else {
                        results.failed.push({ id: studentId, reason: 'Update failed' });
                    }
                } catch (error) {
                    results.failed.push({ id: studentId, reason: error.message });
                }
            }

            await this.logActivity('BULK_STUDENT_UPDATE', req.user, { 
                total: studentIds.length,
                successful: results.successful.length,
                failed: results.failed.length
            });

            return this.success(res, results, 'Bulk update completed');

        } catch (error) {
            console.error('❌ Error in bulk update:', error);
            return this.error(res, error, 'Failed to perform bulk update');
        }
    }
}

module.exports = new StudentUpdateController();
