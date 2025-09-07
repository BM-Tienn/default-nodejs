module.exports = {
    // SMTP Configuration
    smtp: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        },
        tls: {
            rejectUnauthorized: false
        }
    },

    // Email defaults
    defaults: {
        from: process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@example.com',
        replyTo: process.env.SMTP_REPLY_TO || process.env.SMTP_USER
    },

    // Email templates configuration
    templates: {
        verification: {
            subject: 'Please verify your email address',
            expiresIn: '1h'
        },
        passwordReset: {
            subject: 'Password Reset Request',
            expiresIn: '1h'
        },
        welcome: {
            subject: 'Welcome to Our Platform!'
        }
    },

    // Queue configuration for emails
    queue: {
        name: 'email',
        defaultJobOptions: {
            removeOnComplete: 10,
            removeOnFail: 10,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 2000
            }
        }
    }
};