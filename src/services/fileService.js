const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const googleDriveService = require('./googleDriveService');
const fs = require('fs').promises;
const path = require('path');

class FileService {
    constructor() {
        this.s3 = null;
        this.googleDrive = null;
        this.initializeServices();
    }

    initializeServices() {
        // Initialize S3
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
            this.s3 = new S3Client({
                region: process.env.AWS_REGION || 'us-east-1',
                credentials: {
                    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
                }
            });
        } else {
            console.log('S3 service not configured - missing AWS credentials');
        }

        // Initialize Google Drive
        this.googleDrive = googleDriveService;
    }

    async uploadToS3(file, key, bucket = null) {
        if (!this.s3) {
            throw new Error('S3 service not configured');
        }

        const bucketName = bucket || process.env.AWS_S3_BUCKET;
        if (!bucketName) {
            throw new Error('S3 bucket not specified');
        }

        const uploadParams = {
            Bucket: bucketName,
            Key: key,
            Body: file.buffer || await fs.readFile(file.path),
            ContentType: file.mimetype,
            ACL: 'public-read'
        };

        try {
            const command = new PutObjectCommand(uploadParams);
            const result = await this.s3.send(command);
            
            // Construct the public URL
            const url = `https://${bucketName}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${key}`;
            
            return {
                success: true,
                url: url,
                key: key,
                bucket: bucketName
            };
        } catch (error) {
            console.error('S3 upload error:', error);
            throw new Error(`Failed to upload file to S3: ${error.message}`);
        }
    }

    async deleteFromS3(key, bucket = null) {
        if (!this.s3) {
            throw new Error('S3 service not configured');
        }

        const bucketName = bucket || process.env.AWS_S3_BUCKET;
        if (!bucketName) {
            throw new Error('S3 bucket not specified');
        }

        const deleteParams = {
            Bucket: bucketName,
            Key: key
        };

        try {
            const command = new DeleteObjectCommand(deleteParams);
            await this.s3.send(command);
            return { success: true };
        } catch (error) {
            console.error('S3 delete error:', error);
            throw new Error(`Failed to delete file from S3: ${error.message}`);
        }
    }

    async getSignedUrl(key, bucket = null, expires = 3600) {
        if (!this.s3) {
            throw new Error('S3 service not configured');
        }

        const bucketName = bucket || process.env.AWS_S3_BUCKET;
        if (!bucketName) {
            throw new Error('S3 bucket not specified');
        }

        const params = {
            Bucket: bucketName,
            Key: key
        };

        try {
            const command = new GetObjectCommand(params);
            const url = await getSignedUrl(this.s3, command, { expiresIn: expires });
            return { success: true, url };
        } catch (error) {
            console.error('S3 signed URL error:', error);
            throw new Error(`Failed to generate signed URL: ${error.message}`);
        }
    }

    // Google Drive methods
    async uploadToGoogleDrive(file, fileName, folderId = null) {
        if (!this.googleDrive.isAvailable()) {
            throw new Error('Google Drive service not configured');
        }

        try {
            const fileBuffer = file.buffer || await fs.readFile(file.path);
            const result = await this.googleDrive.uploadFile(
                fileBuffer,
                fileName,
                file.mimetype,
                folderId || process.env.GOOGLE_DRIVE_FOLDER_ID
            );

            if (!result.success) {
                throw new Error(result.error);
            }

            return {
                success: true,
                fileId: result.fileId,
                fileName: result.fileName,
                webViewLink: result.webViewLink,
                webContentLink: result.webContentLink
            };
        } catch (error) {
            console.error('Google Drive upload error:', error);
            throw new Error(`Failed to upload file to Google Drive: ${error.message}`);
        }
    }

    async deleteFromGoogleDrive(fileId) {
        if (!this.googleDrive.isAvailable()) {
            throw new Error('Google Drive service not configured');
        }

        try {
            const result = await this.googleDrive.deleteFile(fileId);
            if (!result.success) {
                throw new Error(result.error);
            }
            return { success: true };
        } catch (error) {
            console.error('Google Drive delete error:', error);
            throw new Error(`Failed to delete file from Google Drive: ${error.message}`);
        }
    }

    async getGoogleDriveDownloadLink(fileId) {
        if (!this.googleDrive.isAvailable()) {
            throw new Error('Google Drive service not configured');
        }

        try {
            const result = await this.googleDrive.getDownloadLink(fileId);
            if (!result.success) {
                throw new Error(result.error);
            }
            return { success: true, url: result.file.webContentLink || result.file.webViewLink };
        } catch (error) {
            console.error('Google Drive download link error:', error);
            throw new Error(`Failed to get Google Drive download link: ${error.message}`);
        }
    }

    // Universal upload method that chooses storage based on configuration
    async uploadFile(file, options = {}) {
        const {
            userId,
            prefix = '',
            storageType = this.getPreferredStorageType(),
            s3Bucket,
            googleDriveFolderId
        } = options;

        const fileName = this.generateFileName(file.originalname, userId, prefix);

        switch (storageType) {
            case 's3':
                if (!this.s3) {
                    throw new Error('S3 storage requested but not configured');
                }
                return await this.uploadToS3(file, fileName, s3Bucket);

            case 'google_drive':
                if (!this.googleDrive.isAvailable()) {
                    throw new Error('Google Drive storage requested but not configured');
                }
                return await this.uploadToGoogleDrive(file, fileName, googleDriveFolderId);

            case 'local':
            default:
                // For local storage, we assume multer already handled the file
                return {
                    success: true,
                    path: file.path,
                    filename: file.filename
                };
        }
    }

    // Universal delete method
    async deleteFile(media) {
        switch (media.storage_type) {
            case 's3':
                if (media.s3_key) {
                    return await this.deleteFromS3(media.s3_key, media.s3_bucket);
                }
                break;

            case 'google_drive':
                if (media.drive_file_id) {
                    return await this.deleteFromGoogleDrive(media.drive_file_id);
                }
                break;

            case 'local':
            default:
                if (media.path) {
                    return await this.deleteLocalFile(media.path);
                }
                break;
        }
        return { success: false, error: 'No valid storage information found' };
    }

    getPreferredStorageType() {
        // Check if default storage type is specified in environment
        const defaultType = process.env.DEFAULT_STORAGE_TYPE;
        if (defaultType && defaultType !== 'auto') {
            if (this.isStorageAvailable(defaultType)) {
                return defaultType;
            } else {
                console.warn(`Preferred storage type '${defaultType}' is not available, falling back to auto selection`);
            }
        }
        
        // Auto selection: Priority: Google Drive > S3 > Local
        if (this.googleDrive.isAvailable()) {
            return 'google_drive';
        }
        if (this.s3) {
            return 's3';
        }
        return 'local';
    }

    isStorageAvailable(type) {
        switch (type) {
            case 's3':
                return !!this.s3;
            case 'google_drive':
                return this.googleDrive.isAvailable();
            case 'local':
            default:
                return true;
        }
    }

    async deleteLocalFile(filePath) {
        try {
            await fs.unlink(filePath);
            return { success: true };
        } catch (error) {
            console.error('Local file delete error:', error);
            throw new Error(`Failed to delete local file: ${error.message}`);
        }
    }

    generateFileName(originalName, userId = null, prefix = '') {
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 15);
        const extension = path.extname(originalName);
        const baseName = path.basename(originalName, extension);
        
        let fileName = `${timestamp}_${randomString}${extension}`;
        
        if (prefix) {
            fileName = `${prefix}_${fileName}`;
        }
        
        if (userId) {
            return `users/${userId}/${fileName}`;
        }
        
        return `uploads/${fileName}`;
    }

    validateFileType(file, allowedTypes) {
        const fileExtension = path.extname(file.originalname).toLowerCase();
        const mimeType = file.mimetype.toLowerCase();
        
        return allowedTypes.some(type => {
            if (type.startsWith('.')) {
                return fileExtension === type;
            }
            return mimeType.includes(type);
        });
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

module.exports = new FileService();