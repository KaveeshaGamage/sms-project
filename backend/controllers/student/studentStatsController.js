// backend/controllers/student/studentStatsController.js
const StudentBaseController = require('./studentBaseController');

class StudentStatsController extends StudentBaseController {
    // @desc    Get student statistics
    // @route   GET /api/students/statistics
    // @access  Private
    async getStatistics(req, res) {
        try {
            const statistics = await this.model.getStatistics();
            const allStudents = await this.model.findAll({});

            // Department-wise distribution
            const departmentStats = {};
            // Status distribution
            const statusStats = {
                active: 0,
                inactive: 0,
                'on-leave': 0,
                graduated: 0
            };

            allStudents.forEach(student => {
                // Department stats
                if (!departmentStats[student.department]) {
                    departmentStats[student.department] = {
                        total: 0,
                        students: []
                    };
                }
                departmentStats[student.department].total++;
                departmentStats[student.department].students.push(student.id);

                // Status stats
                statusStats[student.status]++;
            });

            // Calculate GPA distribution
            const gpaRanges = {
                '3.5-4.0': 0,
                '3.0-3.49': 0,
                '2.5-2.99': 0,
                '2.0-2.49': 0,
                'below 2.0': 0,
                'no gpa': 0
            };

            allStudents.forEach(student => {
                if (!student.previous_gpa) {
                    gpaRanges['no gpa']++;
                } else if (student.previous_gpa >= 3.5) {
                    gpaRanges['3.5-4.0']++;
                } else if (student.previous_gpa >= 3.0) {
                    gpaRanges['3.0-3.49']++;
                } else if (student.previous_gpa >= 2.5) {
                    gpaRanges['2.5-2.99']++;
                } else if (student.previous_gpa >= 2.0) {
                    gpaRanges['2.0-2.49']++;
                } else {
                    gpaRanges['below 2.0']++;
                }
            });

            return this.success(res, {
                overview: {
                    totalStudents: statistics.total_students || 0,
                    activeStudents: statistics.active_students || 0,
                    inactiveStudents: statistics.inactive_students || 0,
                    graduatedStudents: statistics.graduated_students || 0,
                    totalDepartments: statistics.total_departments || 0,
                    averageGPA: statistics.average_gpa ? parseFloat(statistics.average_gpa).toFixed(2) : 'N/A'
                },
                byDepartment: departmentStats,
                byStatus: statusStats,
                byGPA: gpaRanges,
                recentStudents: await this.getRecentStudents(5)
            }, 'Statistics fetched successfully');

        } catch (error) {
            return this.error(res, error, 'Failed to fetch statistics');
        }
    }

    // Helper to get recent students
    async getRecentStudents(limit = 5) {
        try {
            const students = await this.model.findAll({});
            return students
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, limit)
                .map(s => this.formatStudentResponse(s));
        } catch (error) {
            console.error('Error fetching recent students:', error);
            return [];
        }
    }

    // @desc    Get enrollment trends
    // @route   GET /api/students/trends
    // @access  Private
    async getEnrollmentTrends(req, res) {
        try {
            const students = await this.model.findAll({});

            // Group by enrollment year
            const yearlyTrends = {};
            students.forEach(student => {
                const year = student.enrollment_year;
                if (!yearlyTrends[year]) {
                    yearlyTrends[year] = 0;
                }
                yearlyTrends[year]++;
            });

            const years = Object.keys(yearlyTrends).sort();
            const counts = years.map(year => yearlyTrends[year]);

            return this.success(res, {
                labels: years,
                data: counts
            }, 'Trends fetched successfully');

        } catch (error) {
            return this.error(res, error, 'Failed to fetch trends');
        }
    }
}

module.exports = new StudentStatsController();