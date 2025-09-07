const multer = require('multer');
const multerS3 = require('multer-s3');
const { getS3Client } = require('./aws_s3');
const path = require('path');

const createUploadMiddleware = (options = {}) => {
    const {
        destination = 'uploads/',
        allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        maxSize = 5 * 1024 * 1024, // 5MB default
        useS3 = false
    } = options;

    // File filter
    const fileFilter = (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`File type not allowed. Allowed types: ${allowedTypes.join(', ')}`), false);
        }
    };

    let upload;

    if (useS3 && process.env.AWS_S3_BUCKET && getS3Client()) {
        // S3 Upload
        upload = multer({
            storage: multerS3({
                s3: getS3Client(),
                bucket: process.env.AWS_S3_BUCKET,
                key: function (req, file, cb) {
                    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
                    cb(null, destination + uniqueSuffix + path.extname(file.originalname));
                }
            }),
            fileFilter,
            limits: { fileSize: maxSize }
        });
    } else {
        // Local Upload
        upload = multer({
            storage: multer.diskStorage({
                destination: function (req, file, cb) {
                    cb(null, path.join(__dirname, '..', 'public', destination));
                },
                filename: function (req, file, cb) {
                    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
                    cb(null, uniqueSuffix + path.extname(file.originalname));
                }
            }),
            fileFilter,
            limits: { fileSize: maxSize }
        });
    }

    return upload;
};

// Pre-configured upload middlewares
const imageUpload = createUploadMiddleware({
    destination: 'images/',
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    maxSize: 5 * 1024 * 1024, // 5MB
    useS3: process.env.USE_S3_UPLOAD === 'true'
});

const fileUpload = createUploadMiddleware({
    destination: 'files/',
    allowedTypes: ['*'], // Allow all file types
    maxSize: 10 * 1024 * 1024, // 10MB
    useS3: process.env.USE_S3_UPLOAD === 'true'
});

module.exports = {
    createUploadMiddleware,
    imageUpload,
    fileUpload
};