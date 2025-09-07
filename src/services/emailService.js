const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs').promises;

class EmailService {
    constructor() {
        this.transporter = null;
        this.initializeTransporter();
    }

    initializeTransporter() {
        // Only initialize if environment variables are set
        if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
            this.transporter = nodemailer.createTransporter({
                host: process.env.SMTP_HOST,
                port: process.env.SMTP_PORT || 587,
                secure: process.env.SMTP_SECURE === 'true',
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });
        } else {
            console.log('Email service not configured - missing SMTP environment variables');
        }
    }

    async sendEmail(to, subject, html, text = null) {
        if (!this.transporter) {
            console.log('Email service not configured, skipping email send');
            return { success: false, message: 'Email service not configured' };
        }

        try {
            const mailOptions = {
                from: process.env.SMTP_FROM || process.env.SMTP_USER,
                to,
                subject,
                html,
                text
            };

            const result = await this.transporter.sendMail(mailOptions);
            console.log('Email sent successfully:', result.messageId);
            return { success: true, messageId: result.messageId };
        } catch (error) {
            console.error('Failed to send email:', error);
            return { success: false, error: error.message };
        }
    }

    async sendVerificationEmail(user, verificationToken) {
        const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
        
        const html = `
            <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
                <h2>Welcome to Our Platform!</h2>
                <p>Hello ${user.name},</p>
                <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${verificationUrl}" 
                       style="background-color: #007bff; color: white; padding: 12px 30px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Verify Email Address
                    </a>
                </div>
                <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                <p>${verificationUrl}</p>
                <p>This link will expire in 1 hour.</p>
                <p>If you didn't create an account, please ignore this email.</p>
                <hr>
                <p style="font-size: 12px; color: #666;">
                    This is an automated email, please do not reply.
                </p>
            </div>
        `;

        return await this.sendEmail(
            user.email,
            'Please verify your email address',
            html
        );
    }

    async sendPasswordResetEmail(user, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
        
        const html = `
            <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
                <h2>Password Reset Request</h2>
                <p>Hello ${user.name},</p>
                <p>You have requested to reset your password. Click the button below to reset it:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" 
                       style="background-color: #dc3545; color: white; padding: 12px 30px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Reset Password
                    </a>
                </div>
                <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                <p>${resetUrl}</p>
                <p>This link will expire in 1 hour.</p>
                <p>If you didn't request this password reset, please ignore this email.</p>
                <hr>
                <p style="font-size: 12px; color: #666;">
                    This is an automated email, please do not reply.
                </p>
            </div>
        `;

        return await this.sendEmail(
            user.email,
            'Password Reset Request',
            html
        );
    }

    async sendWelcomeEmail(user) {
        const html = `
            <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
                <h2>Welcome to Our Platform!</h2>
                <p>Hello ${user.name},</p>
                <p>Your email has been successfully verified and your account is now active!</p>
                <p>You can now start using all our features.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" 
                       style="background-color: #28a745; color: white; padding: 12px 30px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Login to Your Account
                    </a>
                </div>
                <p>Thank you for joining us!</p>
                <hr>
                <p style="font-size: 12px; color: #666;">
                    This is an automated email, please do not reply.
                </p>
            </div>
        `;

        return await this.sendEmail(
            user.email,
            'Welcome! Your account is now active',
            html
        );
    }
}

module.exports = new EmailService();