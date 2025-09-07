const { S3Client } = require("@aws-sdk/client-s3");
require('dotenv').config();

let s3Client = null;

const initS3 = () => {
    try {
        // Check if AWS credentials are configured
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !process.env.AWS_REGION) {
            console.warn('Warning: AWS S3 credentials not configured. S3 will not be available.');
            return null;
        }

        s3Client = new S3Client({
            region: process.env.AWS_REGION,
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
            }
        });

        console.log('AWS S3 client initialized successfully');
        return s3Client;
    } catch (error) {
        console.error('AWS S3 initialization error:', error.message);
        return null;
    }
};

const getS3Client = () => {
    if (!s3Client) {
        return initS3();
    }
    return s3Client;
};

module.exports = {
    initS3,
    getS3Client,
    s3Client: getS3Client()
};