const User = require('../models/userModel');
const bcrypt = require('bcryptjs');
const emailService = require('./emailService');

class AuthService {
    async registerUser(userData) {
        try {
            const { name, email, password, phone } = userData;

            // Check if user already exists
            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                throw new Error('User with this email already exists');
            }

            // Create new user
            const user = new User({
                name,
                email: email.toLowerCase(),
                password,
                phone,
                type: 'user',
                active: 0,
                verify_email: 0
            });

            await user.save();

            // Generate verification token
            const { token, code } = await user.generateVerificationCode();

            // Send verification email
            if (process.env.NODE_ENV !== 'development') {
                await emailService.sendVerificationEmail(user, token);
            }

            return {
                user,
                verificationToken: process.env.NODE_ENV === 'development' ? token : undefined,
                verificationCode: process.env.NODE_ENV === 'development' ? code : undefined
            };
        } catch (error) {
            throw error;
        }
    }

    async verifyEmail(token) {
        try {
            const jwt = require('jsonwebtoken');
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
            
            if (decoded.type !== 'email_verification') {
                throw new Error('Invalid token type');
            }

            const user = await User.findById(decoded.id);
            if (!user) {
                throw new Error('User not found');
            }

            // Activate user
            user.active = 1;
            user.verify_email = 1;
            user.active_code = null;
            await user.save();

            // Send welcome email
            if (process.env.NODE_ENV !== 'development') {
                await emailService.sendWelcomeEmail(user);
            }

            // Generate auth token
            const authToken = await user.generateAuthToken();

            return { user, token: authToken };
        } catch (error) {
            throw error;
        }
    }

    async loginUser(email, password) {
        try {
            const user = await User.findByEmail(email).populate('role');
            if (!user) {
                throw new Error('Invalid credentials');
            }

            const isPasswordValid = await user.verifyPassword(password);
            if (!isPasswordValid) {
                throw new Error('Invalid credentials');
            }

            if (user.active !== 1) {
                throw new Error('Account is not active. Please verify your email.');
            }

            const token = await user.generateAuthToken();
            return { user, token };
        } catch (error) {
            throw error;
        }
    }

    async requestPasswordReset(email) {
        try {
            const user = await User.findByEmail(email);
            if (!user) {
                // Don't reveal whether user exists
                return { message: 'If an account with this email exists, a reset link has been sent' };
            }

            const { token, code } = await user.generatePasswordResetToken();

            // Send reset email
            if (process.env.NODE_ENV !== 'development') {
                await emailService.sendPasswordResetEmail(user, token);
            }

            return {
                message: 'Password reset instructions have been sent to your email',
                resetToken: process.env.NODE_ENV === 'development' ? token : undefined,
                resetCode: process.env.NODE_ENV === 'development' ? code : undefined
            };
        } catch (error) {
            throw error;
        }
    }

    async resetPassword(token, newPassword) {
        try {
            const jwt = require('jsonwebtoken');
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
            
            if (decoded.type !== 'password_reset') {
                throw new Error('Invalid token type');
            }

            const user = await User.findById(decoded.id);
            if (!user) {
                throw new Error('User not found');
            }

            user.password = newPassword;
            user.forgot_password_code = null;
            await user.save();

            return { message: 'Password has been reset successfully' };
        } catch (error) {
            throw error;
        }
    }

    async socialLogin(provider, accessToken) {
        try {
            const axios = require('axios');
            let userData;

            // Get user data from social provider
            if (provider === 'google') {
                const response = await axios.get(
                    `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`
                );
                userData = {
                    id: response.data.sub,
                    email: response.data.email,
                    name: response.data.name,
                    avatar_url: response.data.picture
                };
            } else if (provider === 'facebook') {
                const response = await axios.get(
                    `https://graph.facebook.com/v2.8/me?access_token=${accessToken}&fields=id,name,email,picture`
                );
                userData = {
                    id: response.data.id,
                    email: response.data.email,
                    name: response.data.name,
                    avatar_url: response.data.picture?.data?.url
                };
            } else {
                throw new Error('Unsupported provider. Supported providers: google, facebook');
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

            const token = await user.generateAuthToken();
            return { user, token };
        } catch (error) {
            if (error.response?.status === 401) {
                throw new Error('Social provider access token is invalid');
            }
            throw error;
        }
    }
}

module.exports = new AuthService();