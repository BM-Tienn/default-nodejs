const queueService = require('./queueService');
const emailService = require('../services/emailService');

// Create email queue
const emailQueue = queueService.createQueue('email', {
    delay: 1000, // 1 second delay
    attempts: 5,
    backoff: {
        type: 'exponential',
        delay: 3000
    }
});

// Process email jobs
emailQueue.process('send-verification-email', async (job) => {
    const { user, token } = job.data;
    console.log(`Processing verification email for user: ${user.email}`);
    
    try {
        const result = await emailService.sendVerificationEmail(user, token);
        if (!result.success) {
            throw new Error(result.message || 'Failed to send verification email');
        }
        return result;
    } catch (error) {
        console.error('Failed to send verification email:', error);
        throw error;
    }
});

emailQueue.process('send-password-reset-email', async (job) => {
    const { user, token } = job.data;
    console.log(`Processing password reset email for user: ${user.email}`);
    
    try {
        const result = await emailService.sendPasswordResetEmail(user, token);
        if (!result.success) {
            throw new Error(result.message || 'Failed to send password reset email');
        }
        return result;
    } catch (error) {
        console.error('Failed to send password reset email:', error);
        throw error;
    }
});

emailQueue.process('send-welcome-email', async (job) => {
    const { user } = job.data;
    console.log(`Processing welcome email for user: ${user.email}`);
    
    try {
        const result = await emailService.sendWelcomeEmail(user);
        if (!result.success) {
            throw new Error(result.message || 'Failed to send welcome email');
        }
        return result;
    } catch (error) {
        console.error('Failed to send welcome email:', error);
        throw error;
    }
});

emailQueue.process('send-custom-email', async (job) => {
    const { to, subject, html, text } = job.data;
    console.log(`Processing custom email to: ${to}`);
    
    try {
        const result = await emailService.sendEmail(to, subject, html, text);
        if (!result.success) {
            throw new Error(result.message || 'Failed to send custom email');
        }
        return result;
    } catch (error) {
        console.error('Failed to send custom email:', error);
        throw error;
    }
});

// Helper functions to add jobs
const addVerificationEmailJob = async (user, token, options = {}) => {
    return await emailQueue.add('send-verification-email', { user, token }, {
        delay: options.delay || 0,
        attempts: options.attempts || 3,
        ...options
    });
};

const addPasswordResetEmailJob = async (user, token, options = {}) => {
    return await emailQueue.add('send-password-reset-email', { user, token }, {
        delay: options.delay || 0,
        attempts: options.attempts || 3,
        ...options
    });
};

const addWelcomeEmailJob = async (user, options = {}) => {
    return await emailQueue.add('send-welcome-email', { user }, {
        delay: options.delay || 2000, // 2 seconds delay for welcome email
        attempts: options.attempts || 3,
        ...options
    });
};

const addCustomEmailJob = async (to, subject, html, text = null, options = {}) => {
    return await emailQueue.add('send-custom-email', { to, subject, html, text }, {
        delay: options.delay || 0,
        attempts: options.attempts || 3,
        ...options
    });
};

module.exports = {
    emailQueue,
    addVerificationEmailJob,
    addPasswordResetEmailJob,
    addWelcomeEmailJob,
    addCustomEmailJob
};