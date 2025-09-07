const User = require('../models/userModel');

// Get all users (admin only)
const getUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const type = req.query.type || '';

        const query = {};
        
        // Search by name or email
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        // Filter by type
        if (type) {
            query.type = type;
        }

        const options = {
            page,
            limit,
            sort: { created_at: -1 },
            populate: 'role'
        };

        const users = await User.paginate(query, options);

        res.json({
            message: req.__('user.list_success') || 'Users retrieved successfully',
            data: users
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            error: 'Failed to get users',
            message: req.__('user.list_error') || 'Failed to retrieve users'
        });
    }
};

// Get user by ID
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findById(id).populate('role');
        
        if (!user) {
            return res.status(404).json({
                error: 'User not found',
                message: req.__('user.not_found') || 'User not found'
            });
        }

        res.json({
            message: req.__('user.get_success') || 'User retrieved successfully',
            data: user
        });
    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({
            error: 'Failed to get user',
            message: req.__('user.get_error') || 'Failed to retrieve user'
        });
    }
};

// Update user profile
const updateProfile = async (req, res) => {
    try {
        const { name, phone, bio, language } = req.body;
        const user = req.user;

        // Update allowed fields
        if (name) user.name = name;
        if (phone !== undefined) user.phone = phone;
        if (bio !== undefined) user.bio = bio;
        if (language) user.language = language;

        await user.save();

        res.json({
            message: req.__('user.update_success') || 'Profile updated successfully',
            data: user
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            error: 'Failed to update profile',
            message: req.__('user.update_error') || 'Failed to update user profile'
        });
    }
};

// Update user (admin only)
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, bio, type, active, verify_email } = req.body;

        const user = await User.findById(id);
        
        if (!user) {
            return res.status(404).json({
                error: 'User not found',
                message: req.__('user.not_found') || 'User not found'
            });
        }

        // Update fields
        if (name) user.name = name;
        if (email) user.email = email.toLowerCase();
        if (phone !== undefined) user.phone = phone;
        if (bio !== undefined) user.bio = bio;
        if (type) user.type = type;
        if (active !== undefined) user.active = active;
        if (verify_email !== undefined) user.verify_email = verify_email;

        await user.save();

        res.json({
            message: req.__('user.update_success') || 'User updated successfully',
            data: user
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                error: 'Email already exists',
                message: req.__('user.email_exists') || 'Email address is already in use'
            });
        }

        console.error('Update user error:', error);
        res.status(500).json({
            error: 'Failed to update user',
            message: req.__('user.update_error') || 'Failed to update user'
        });
    }
};

// Delete user (admin only)
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Prevent deleting self
        if (id === req.user._id.toString()) {
            return res.status(400).json({
                error: 'Cannot delete yourself',
                message: req.__('user.cannot_delete_self') || 'You cannot delete your own account'
            });
        }

        const user = await User.findById(id);
        
        if (!user) {
            return res.status(404).json({
                error: 'User not found',
                message: req.__('user.not_found') || 'User not found'
            });
        }

        await User.findByIdAndDelete(id);

        res.json({
            message: req.__('user.delete_success') || 'User deleted successfully'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            error: 'Failed to delete user',
            message: req.__('user.delete_error') || 'Failed to delete user'
        });
    }
};

// Change password
const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        const user = req.user;

        // Verify current password
        const isCurrentPasswordValid = await user.verifyPassword(current_password);
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                error: 'Invalid current password',
                message: req.__('user.invalid_current_password') || 'Current password is incorrect'
            });
        }

        // Update password
        user.password = new_password;
        await user.save();

        res.json({
            message: req.__('user.password_changed') || 'Password changed successfully'
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            error: 'Failed to change password',
            message: req.__('user.password_change_error') || 'Failed to change password'
        });
    }
};

// Upload avatar
const uploadAvatar = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: 'No file uploaded',
                message: req.__('user.no_file') || 'Please select an image to upload'
            });
        }

        const user = req.user;
        
        // Update avatar URL
        if (req.file.location) {
            // S3 upload
            user.avatar_url = req.file.location;
        } else {
            // Local upload
            user.avatar_url = `uploads/images/${req.file.filename}`;
        }

        await user.save();

        res.json({
            message: req.__('user.avatar_uploaded') || 'Avatar updated successfully',
            avatar_url: user.avatar
        });
    } catch (error) {
        console.error('Upload avatar error:', error);
        res.status(500).json({
            error: 'Failed to upload avatar',
            message: req.__('user.avatar_upload_error') || 'Failed to upload avatar'
        });
    }
};

// Get user statistics (admin only)
const getUserStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const activeUsers = await User.countDocuments({ active: 1 });
        const verifiedUsers = await User.countDocuments({ verify_email: 1 });
        const adminUsers = await User.countDocuments({ type: 'admin' });

        const stats = {
            total: totalUsers,
            active: activeUsers,
            verified: verifiedUsers,
            admins: adminUsers,
            inactive: totalUsers - activeUsers,
            unverified: totalUsers - verifiedUsers
        };

        res.json({
            message: req.__('user.stats_success') || 'User statistics retrieved successfully',
            data: stats
        });
    } catch (error) {
        console.error('Get user stats error:', error);
        res.status(500).json({
            error: 'Failed to get user statistics',
            message: req.__('user.stats_error') || 'Failed to retrieve user statistics'
        });
    }
};

module.exports = {
    getUsers,
    getUserById,
    updateProfile,
    updateUser,
    deleteUser,
    changePassword,
    uploadAvatar,
    getUserStats
};