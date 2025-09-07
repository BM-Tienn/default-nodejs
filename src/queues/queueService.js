const Queue = require('bull');
const Redis = require('ioredis');

class QueueService {
    constructor() {
        this.redis = null;
        this.queues = {};
        this.initializeRedis();
    }

    initializeRedis() {
        // Only initialize if Redis connection string is provided
        if (process.env.REDIS_URL || (process.env.REDIS_HOST && process.env.REDIS_PORT)) {
            const redisConfig = process.env.REDIS_URL ? process.env.REDIS_URL : {
                host: process.env.REDIS_HOST || 'localhost',
                port: process.env.REDIS_PORT || 6379,
                password: process.env.REDIS_PASSWORD || undefined,
                db: process.env.REDIS_DB || 0
            };

            this.redis = new Redis(redisConfig);
            
            this.redis.on('connect', () => {
                console.log('Redis connected for queue service');
            });

            this.redis.on('error', (err) => {
                console.error('Redis connection error:', err);
            });
        } else {
            console.log('Queue service not configured - missing Redis configuration');
        }
    }

    createQueue(name, options = {}) {
        if (!this.redis) {
            console.log('Queue service not configured, returning mock queue');
            return {
                add: async () => ({ id: 'mock' }),
                process: () => {},
                on: () => {}
            };
        }

        if (this.queues[name]) {
            return this.queues[name];
        }

        const queue = new Queue(name, {
            redis: {
                host: process.env.REDIS_HOST || 'localhost',
                port: process.env.REDIS_PORT || 6379,
                password: process.env.REDIS_PASSWORD || undefined,
                db: process.env.REDIS_DB || 0
            },
            defaultJobOptions: {
                removeOnComplete: 10,
                removeOnFail: 10,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000
                },
                ...options
            }
        });

        // Add error handling
        queue.on('error', (error) => {
            console.error(`Queue ${name} error:`, error);
        });

        queue.on('waiting', (jobId) => {
            console.log(`Job ${jobId} is waiting in queue ${name}`);
        });

        queue.on('active', (job, jobPromise) => {
            console.log(`Job ${job.id} started in queue ${name}`);
        });

        queue.on('completed', (job, result) => {
            console.log(`Job ${job.id} completed in queue ${name}`);
        });

        queue.on('failed', (job, err) => {
            console.error(`Job ${job.id} failed in queue ${name}:`, err);
        });

        this.queues[name] = queue;
        return queue;
    }

    getQueue(name) {
        return this.queues[name];
    }

    async addJob(queueName, jobName, data, options = {}) {
        const queue = this.getQueue(queueName);
        if (!queue) {
            throw new Error(`Queue ${queueName} not found`);
        }

        return await queue.add(jobName, data, options);
    }

    async closeAllQueues() {
        const closePromises = Object.values(this.queues).map(queue => queue.close());
        await Promise.all(closePromises);
        
        if (this.redis) {
            await this.redis.disconnect();
        }
    }
}

module.exports = new QueueService();