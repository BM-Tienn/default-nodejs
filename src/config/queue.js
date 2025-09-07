module.exports = {
    // Redis connection configuration
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        db: process.env.REDIS_DB || 0,
        connectTimeout: 10000,
        lazyConnect: true,
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 100,
        enableReadyCheck: true,
        maxLoadingTimeout: 5000
    },

    // Queue default options
    defaultJobOptions: {
        removeOnComplete: 10,
        removeOnFail: 10,
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000
        }
    },

    // Individual queue configurations
    queues: {
        email: {
            name: 'email',
            concurrency: 5,
            defaultJobOptions: {
                removeOnComplete: 20,
                removeOnFail: 20,
                attempts: 5,
                backoff: {
                    type: 'exponential',
                    delay: 3000
                }
            }
        },
        'media-processing': {
            name: 'media-processing',
            concurrency: 2,
            defaultJobOptions: {
                removeOnComplete: 5,
                removeOnFail: 10,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 5000
                }
            }
        },
        notifications: {
            name: 'notifications',
            concurrency: 10,
            defaultJobOptions: {
                removeOnComplete: 15,
                removeOnFail: 15,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000
                }
            }
        }
    }
};