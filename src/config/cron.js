module.exports = {
    // Cron job schedule configuration
    jobs: {
        'cleanup-inactive-users': {
            schedule: '0 2 * * *', // Daily at 2 AM
            enabled: process.env.ENABLE_USER_CLEANUP === 'true',
            timezone: process.env.TIMEZONE || 'UTC',
            description: 'Clean up inactive users who haven\'t verified email in 7 days'
        },
        'cleanup-failed-media': {
            schedule: '0 3 * * *', // Daily at 3 AM
            enabled: process.env.ENABLE_MEDIA_CLEANUP === 'true',
            timezone: process.env.TIMEZONE || 'UTC',
            description: 'Clean up failed media uploads older than 1 day'
        },
        'cleanup-temp-files': {
            schedule: '0 */6 * * *', // Every 6 hours
            enabled: process.env.ENABLE_TEMP_CLEANUP === 'true',
            timezone: process.env.TIMEZONE || 'UTC',
            description: 'Clean up temporary files older than specified age'
        },
        'daily-reports': {
            schedule: '0 1 * * *', // Daily at 1 AM
            enabled: process.env.ENABLE_DAILY_REPORTS === 'true',
            timezone: process.env.TIMEZONE || 'UTC',
            description: 'Generate daily usage reports'
        },
        'cleanup-expired-tokens': {
            schedule: '0 * * * *', // Every hour
            enabled: process.env.ENABLE_TOKEN_CLEANUP === 'true',
            timezone: process.env.TIMEZONE || 'UTC',
            description: 'Clean up expired authentication tokens'
        }
    },

    // Global cron configuration
    global: {
        enabled: process.env.ENABLE_CRON_JOBS === 'true',
        timezone: process.env.TIMEZONE || 'UTC',
        logLevel: process.env.CRON_LOG_LEVEL || 'info'
    },

    // Cleanup configuration
    cleanup: {
        inactiveUsersDays: parseInt(process.env.INACTIVE_USERS_CLEANUP_DAYS) || 7,
        failedMediaHours: parseInt(process.env.FAILED_MEDIA_CLEANUP_HOURS) || 24,
        tempFilesHours: parseInt(process.env.TEMP_FILES_CLEANUP_HOURS) || 6,
        expiredTokensHours: parseInt(process.env.EXPIRED_TOKENS_CLEANUP_HOURS) || 1
    }
};