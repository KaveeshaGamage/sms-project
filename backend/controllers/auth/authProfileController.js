const AuthBaseController = require('./authBaseController');

class AuthProfileController extends AuthBaseController {
    async getProfile(req, res) {
        try {
            const user = await this.model.findById(req.user.id);
            
            if (!user) {
                return this.error(res, null, 'User not found', 404);
            }

            return this.success(res, {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    role: user.role,
                    lastLogin: user.last_login,
                    isActive: user.is_active
                }
            }, 'Profile fetched successfully');
        } catch (error) {
            console.error('Get profile error:', error);
            return this.error(res, error, 'Failed to fetch profile');
        }
    }

    async updateProfile(req, res) {
        try {
            const { firstName, lastName, email } = req.body;

            if (!firstName || !lastName || !email) {
                return this.error(res, null, 'All fields are required', 400);
            }

            if (email !== req.user.email) {
                const existingUser = await this.model.findByEmail(email);
                if (existingUser && existingUser.id !== req.user.id) {
                    return this.error(res, null, 'Email already in use', 400);
                }
            }

            await this.model.updateProfile(req.user.id, {
                firstName,
                lastName,
                email
            });

            const updatedUser = await this.model.findById(req.user.id);

            return this.success(res, {
                user: {
                    id: updatedUser.id,
                    email: updatedUser.email,
                    firstName: updatedUser.first_name,
                    lastName: updatedUser.last_name,
                    role: updatedUser.role
                }
            }, 'Profile updated successfully');
        } catch (error) {
            console.error('Update profile error:', error);
            return this.error(res, error, 'Failed to update profile');
        }
    }
}

module.exports = new AuthProfileController();