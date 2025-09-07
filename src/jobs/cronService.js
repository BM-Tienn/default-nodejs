const cron = require('node-cron');
const User = require('../models/userModel');
const Media = require('../models/mediaModel');
const fs = require('fs').promises;
const path = require('path');

class CronService {
    constructor() {
        this.jobs = [];
        this.isInitialized = false;
    }

    init() {
        if (this.isInitialized) {
            console.log('Cron service already initialized');
            return;
        }

        // Only start cron jobs if explicitly enabled
        if (process.env.ENABLE_CRON_JOBS === 'true') {
            this.startAllJobs();
            this.isInitialized = true;
            console.log('Cron service initialized');
        } else {
            console.log('Cron jobs disabled - set ENABLE_CRON_JOBS=true to enable');
        }
    }

    startAllJobs() {
        // Clean up inactive users (every day at 2 AM)
        this.scheduleJob('cleanup-inactive-users', '0 2 * * *', this.cleanupInactiveUsers);

        // Clean up failed media uploads (every day at 3 AM)
        this.scheduleJob('cleanup-failed-media', '0 3 * * *', this.cleanupFailedMedia);

        // Clean up temporary files (every 6 hours)
        this.scheduleJob('cleanup-temp-files', '0 */6 * * *', this.cleanupTempFiles);

        // Generate daily reports (every day at 1 AM)
        this.scheduleJob('daily-reports', '0 1 * * *', this.generateDailyReports);

        // Clean up old tokens (every hour)
        this.scheduleJob('cleanup-expired-tokens', '0 * * * *', this.cleanupExpiredTokens);

        console.log(`Started ${this.jobs.length} cron jobs`);
    }

    scheduleJob(name, schedule, task) {
        try {
            const job = cron.schedule(schedule, async () => {
                console.log(`Running cron job: ${name}`);
                try {
                    await task();
                    console.log(`Completed cron job: ${name}`);
                } catch (error) {
                    console.error(`Error in cron job ${name}:`, error);
                }
            }, {
                scheduled: true,
                timezone: process.env.TIMEZONE || 'UTC'
            });

            this.jobs.push({ name, schedule, job, task });
            console.log(`Scheduled cron job: ${name} (${schedule})`);
        } catch (error) {
            console.error(`Failed to schedule cron job ${name}:`, error);
        }
    }

    async cleanupInactiveUsers() {
        try {
            // Delete users who haven't verified email in 7 days
            const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            
            const result = await User.deleteMany({
                active: 0,
                verify_email: 0,
                created_at: { $lt: sevenDaysAgo }
            });

            console.log(`Cleaned up ${result.deletedCount} inactive users`);
        } catch (error) {
            console.error('Error cleaning up inactive users:', error);
        }
    }

    async cleanupFailedMedia() {
        try {
            // Delete media records with error status older than 1 day
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            
            const failedMedia = await Media.find({
                status: 'error',
                created_at: { $lt: oneDayAgo }
            });

            for (const media of failedMedia) {
                // Try to delete local file if exists
                if (media.storage_type === 'local' && media.path) {
                    try {
                        const fullPath = path.resolve(media.path);
                        await fs.unlink(fullPath);
                    } catch (error) {
                        console.warn(`Could not delete file ${media.path}:`, error.message);
                    }
                }
            }

            const result = await Media.deleteMany({
                status: 'error',
                created_at: { $lt: oneDayAgo }
            });

            console.log(`Cleaned up ${result.deletedCount} failed media records`);
        } catch (error) {
            console.error('Error cleaning up failed media:', error);
        }
    }

    async cleanupTempFiles() {
        try {
            const tempDir = path.join(process.cwd(), 'temp');
            const uploadsDir = path.join(process.cwd(), 'uploads', 'temp');
            
            await this.cleanupDirectory(tempDir, 6); // 6 hours
            await this.cleanupDirectory(uploadsDir, 24); // 24 hours
            
            console.log('Cleaned up temporary files');
        } catch (error) {
            console.error('Error cleaning up temp files:', error);
        }
    }

    async cleanupDirectory(dirPath, maxAgeHours) {
        try {
            const stats = await fs.stat(dirPath);
            if (!stats.isDirectory()) return;

            const files = await fs.readdir(dirPath);
            const maxAge = Date.now() - (maxAgeHours * 60 * 60 * 1000);

            for (const file of files) {
                const filePath = path.join(dirPath, file);
                const fileStats = await fs.stat(filePath);
                
                if (fileStats.mtime.getTime() < maxAge) {
                    if (fileStats.isDirectory()) {
                        await fs.rmdir(filePath, { recursive: true });
                    } else {
                        await fs.unlink(filePath);
                    }
                }
            }
        } catch (error) {
            // Directory might not exist, which is fine
            if (error.code !== 'ENOENT') {
                console.warn(`Error cleaning directory ${dirPath}:`, error.message);
            }
        }
    }

    async generateDailyReports() {
        try {
            const today = new Date();
            const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
            
            // Generate user statistics
            const newUsers = await User.countDocuments({
                created_at: { $gte: yesterday, $lt: today }
            });
            
            const verifiedUsers = await User.countDocuments({
                verify_email: 1,
                updated_at: { $gte: yesterday, $lt: today }
            });

            // Generate media statistics
            const newMedia = await Media.countDocuments({
                created_at: { $gte: yesterday, $lt: today }
            });

            const totalSize = await Media.aggregate([
                { $match: { created_at: { $gte: yesterday, $lt: today } } },
                { $group: { _id: null, total: { $sum: '$size' } } }
            ]);

            const report = {
                date: yesterday.toISOString().split('T')[0],
                users: {
                    new: newUsers,
                    verified: verifiedUsers
                },
                media: {
                    new: newMedia,
                    totalSize: totalSize[0]?.total || 0
                },
                generated_at: new Date()
            };

            // Store report (you might want to save this to database or send via email)
            console.log('Daily report generated:', report);
            
            // TODO: Implement report storage/sending logic
            
        } catch (error) {
            console.error('Error generating daily reports:', error);
        }
    }

    async cleanupExpiredTokens() {
        try {
            // This would require adding token expiry tracking to the User model
            // For now, we'll just log
            console.log('Token cleanup would run here (implement based on your token strategy)');
        } catch (error) {
            console.error('Error cleaning up expired tokens:', error);
        }
    }

    stopAllJobs() {
        this.jobs.forEach(({ name, job }) => {
            job.stop();
            console.log(`Stopped cron job: ${name}`);
        });
        this.jobs = [];
        this.isInitialized = false;
        console.log('All cron jobs stopped');
    }

    getJobStatus() {
        return this.jobs.map(({ name, schedule, job }) => ({
            name,
            schedule,
            running: job.running
        }));
    }
}

module.exports = new CronService();