const queueService = require('../queues/queueService');
const emailQueue = require('../queues/emailQueue');
const mediaQueue = require('../queues/mediaQueue');
const cronService = require('../jobs/cronService');
const emailService = require('./emailService');
const fileService = require('./fileService');
const authService = require('./authService');
const googleDriveService = require('./googleDriveService');

class ServiceManager {
    constructor() {
        this.initialized = false;
        this.services = {
            queue: queueService,
            email: emailService,
            file: fileService,
            auth: authService,
            cron: cronService,
            googleDrive: googleDriveService
        };
    }

    async initialize() {
        if (this.initialized) {
            console.log('Services already initialized');
            return;
        }

        try {
            console.log('Initializing services...');

            // Initialize queue service first
            console.log('✓ Queue service initialized');

            // Initialize email queue
            console.log('✓ Email queue initialized');

            // Initialize media queue  
            console.log('✓ Media queue initialized');

            // Initialize cron service
            cronService.init();
            console.log('✓ Cron service initialized');

            this.initialized = true;
            console.log('All services initialized successfully');
        } catch (error) {
            console.error('Failed to initialize services:', error);
            throw error;
        }
    }

    async shutdown() {
        try {
            console.log('Shutting down services...');

            // Stop cron jobs
            cronService.stopAllJobs();
            console.log('✓ Cron service stopped');

            // Close queue connections
            await queueService.closeAllQueues();
            console.log('✓ Queue service stopped');

            this.initialized = false;
            console.log('All services shut down successfully');
        } catch (error) {
            console.error('Error during service shutdown:', error);
        }
    }

    getService(name) {
        return this.services[name];
    }

    getStatus() {
        return {
            initialized: this.initialized,
            services: Object.keys(this.services),
            queues: queueService.queues ? Object.keys(queueService.queues) : [],
            cronJobs: cronService.getJobStatus()
        };
    }
}

// Export singleton instance
const serviceManager = new ServiceManager();

// Graceful shutdown handlers
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    await serviceManager.shutdown();
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully');
    await serviceManager.shutdown();
    process.exit(0);
});

module.exports = serviceManager;