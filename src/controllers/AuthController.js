const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Register new user
const register = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        // Check if user already exists
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({
                error: 'User already exists',
                message: req.__('auth.user_exists') || 'A user with this email already exists'
            });
        }

        // Create new user
        const user = new User({
            name,
            email: email.toLowerCase(),
            password,
            phone,
            type: 'user',
            active: 0, // Needs activation
            verify_email: 0 // Needs email verification
        });

        await user.save();

        // Generate verification token
        const { token, code } = await user.generateVerificationCode();

        // TODO: Send verification email
        // For now, return the code in development
        const response = {
            message: req.__('auth.register_success') || 'Registration successful. Please verify your email.',
            user_id: user._id
        };

        if (process.env.NODE_ENV === 'development') {
            response.verification_code = code;
            response.verification_token = token;
        }

        res.status(201).json(response);
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            error: 'Registration failed',
            message: req.__('auth.register_error') || 'Failed to register user'
        });
    }
};

// Verify email
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
        
        if (decoded.type !== 'email_verification') {
            return res.status(400).json({
                error: 'Invalid token type',
                message: req.__('auth.invalid_token') || 'Invalid verification token'
            });
        }

        // Find user
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(404).json({
                error: 'User not found',
                message: req.__('auth.user_not_found') || 'User not found'
            });
        }

        // Activate user
        user.active = 1;
        user.verify_email = 1;
        user.active_code = null;
        await user.save();

        // Generate auth token
        const authToken = await user.generateAuthToken();

        res.json({
            message: req.__('auth.email_verified') || 'Email verified successfully',
            token: authToken,
            user: user
        });
    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(400).json({
                error: 'Invalid or expired token',
                message: req.__('auth.token_invalid_expired') || 'Verification token is invalid or expired'
            });
        }

        console.error('Email verification error:', error);
        res.status(500).json({
            error: 'Verification failed',
            message: req.__('auth.verify_error') || 'Failed to verify email'
        });
    }
};

// Login user
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await User.findByEmail(email).populate('role');
        if (!user) {
            return res.status(401).json({
                error: 'Invalid credentials',
                message: req.__('auth.invalid_credentials') || 'Invalid email or password'
            });
        }

        // Verify password
        const isPasswordValid = await user.verifyPassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                error: 'Invalid credentials',
                message: req.__('auth.invalid_credentials') || 'Invalid email or password'
            });
        }

        // Check if account is active
        if (user.active !== 1) {
            return res.status(401).json({
                error: 'Account inactive',
                message: req.__('auth.account_inactive') || 'Account is not active. Please verify your email.'
            });
        }

        // Generate auth token
        const token = await user.generateAuthToken();

        res.json({
            message: req.__('auth.login_success') || 'Login successful',
            token,
            user
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            error: 'Login failed',
            message: req.__('auth.login_error') || 'Failed to login'
        });
    }
};

// Social login (Google/Facebook)
const socialLogin = async (req, res) => {
    try {
        const { provider, access_token } = req.body;
        let userData;

        // Get user data from social provider
        if (provider === 'google') {
            const response = await axios.get(
                `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${access_token}`
            );
            userData = {
                id: response.data.sub,
                email: response.data.email,
                name: response.data.name,
                avatar_url: response.data.picture
            };
        } else if (provider === 'facebook') {
            const response = await axios.get(
                `https://graph.facebook.com/v2.8/me?access_token=${access_token}&fields=id,name,email,picture`
            );
            userData = {
                id: response.data.id,
                email: response.data.email,
                name: response.data.name,
                avatar_url: response.data.picture?.data?.url
            };
        } else {
            return res.status(400).json({
                error: 'Unsupported provider',
                message: 'Supported providers: google, facebook'
            });
        }

        // Find existing user by provider ID or email
        let user = await User.findOne({
            $or: [
                { [`provider.${provider}`]: userData.id },
                { email: userData.email.toLowerCase() }
            ]
        });

        if (user) {
            // Update provider info if needed
            if (!user.provider[provider]) {
                user.provider[provider] = userData.id;
                await user.save();
            }
        } else {
            // Create new user
            user = new User({
                name: userData.name,
                email: userData.email.toLowerCase(),
                avatar_url: userData.avatar_url,
                provider: { [provider]: userData.id },
                type: 'user',
                active: 1,
                verify_email: 1,
                password: Math.random().toString(36).slice(-8) // Random password
            });
            await user.save();
        }

        // Generate auth token
        const token = await user.generateAuthToken();

        res.json({
            message: req.__('auth.social_login_success') || 'Social login successful',
            token,
            user
        });
    } catch (error) {
        if (error.response?.status === 401) {
            return res.status(400).json({
                error: 'Invalid access token',
                message: req.__('auth.invalid_social_token') || 'Social provider access token is invalid'
            });
        }

        console.error('Social login error:', error);
        res.status(500).json({
            error: 'Social login failed',
            message: req.__('auth.social_login_error') || 'Failed to login with social provider'
        });
    }
};

// Request password reset
const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findByEmail(email);
        if (!user) {
            // Don't reveal whether user exists
            return res.json({
                message: req.__('auth.reset_sent') || 'If an account with this email exists, a reset link has been sent'
            });
        }

        // Generate reset token
        const { token, code } = await user.generatePasswordResetToken();

        // TODO: Send reset email
        // For now, return the code in development
        const response = {
            message: req.__('auth.reset_sent') || 'Password reset instructions have been sent to your email'
        };

        if (process.env.NODE_ENV === 'development') {
            response.reset_code = code;
            response.reset_token = token;
        }

        res.json(response);
    } catch (error) {
        console.error('Password reset request error:', error);
        res.status(500).json({
            error: 'Reset request failed',
            message: req.__('auth.reset_error') || 'Failed to process password reset request'
        });
    }
};

// Reset password
const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
        
        if (decoded.type !== 'password_reset') {
            return res.status(400).json({
                error: 'Invalid token type',
                message: req.__('auth.invalid_token') || 'Invalid reset token'
            });
        }

        // Find user
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(404).json({
                error: 'User not found',
                message: req.__('auth.user_not_found') || 'User not found'
            });
        }

        // Update password
        user.password = password;
        user.forgot_password_code = null;
        await user.save();

        res.json({
            message: req.__('auth.password_reset_success') || 'Password has been reset successfully'
        });
    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(400).json({
                error: 'Invalid or expired token',
                message: req.__('auth.token_invalid_expired') || 'Reset token is invalid or expired'
            });
        }

        console.error('Password reset error:', error);
        res.status(500).json({
            error: 'Password reset failed',
            message: req.__('auth.password_reset_error') || 'Failed to reset password'
        });
    }
};

// Get current user
const getCurrentUser = async (req, res) => {
    try {
        res.json({
            user: req.user
        });
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({
            error: 'Failed to get user',
            message: req.__('auth.get_user_error') || 'Failed to retrieve user information'
        });
    }
};

// Logout user
const logout = async (req, res) => {
    try {
        // Clear token from database
        await User.updateOne(
            { _id: req.user._id },
            { $unset: { token: 1 } }
        );

        res.json({
            message: req.__('auth.logout_success') || 'Logged out successfully'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            error: 'Logout failed',
            message: req.__('auth.logout_error') || 'Failed to logout'
        });
    }
};

module.exports = {
    register,
    verifyEmail,
    login,
    socialLogin,
    requestPasswordReset,
    resetPassword,
    getCurrentUser,
    logout
};