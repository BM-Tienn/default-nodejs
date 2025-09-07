const queueService = require('./queueService');
const fileService = require('../services/fileService');
const sharp = require('sharp');
const Media = require('../models/mediaModel');

// Create media processing queue
const mediaQueue = queueService.createQueue('media-processing', {
    attempts: 3,
    backoff: {
        type: 'exponential',
        delay: 5000
    }
});

// Process image optimization
mediaQueue.process('optimize-image', async (job) => {
    const { mediaId, filePath, quality = 80 } = job.data;
    console.log(`Processing image optimization for media: ${mediaId}`);
    
    try {
        const media = await Media.findById(mediaId);
        if (!media) {
            throw new Error('Media not found');
        }

        // Only process images
        if (!media.mimetype.startsWith('image/')) {
            return { message: 'Not an image, skipping optimization' };
        }

        // Create optimized versions
        const optimizations = [];

        // Thumbnail (300x300)
        const thumbnailPath = filePath.replace(/(\.[^.]+)$/, '_thumb$1');
        await sharp(filePath)
            .resize(300, 300, { fit: 'cover' })
            .jpeg({ quality: quality })
            .toFile(thumbnailPath);
        optimizations.push({ type: 'thumbnail', path: thumbnailPath });

        // Medium size (800x600)
        const mediumPath = filePath.replace(/(\.[^.]+)$/, '_medium$1');
        await sharp(filePath)
            .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: quality })
            .toFile(mediumPath);
        optimizations.push({ type: 'medium', path: mediumPath });

        // Update media record with optimization info
        media.optimizations = optimizations;
        media.status = 'ready';
        await media.save();

        return { mediaId, optimizations };
    } catch (error) {
        console.error('Failed to optimize image:', error);
        
        // Update media status to error
        await Media.findByIdAndUpdate(mediaId, { status: 'error' });
        throw error;
    }
});

// Process file upload to S3
mediaQueue.process('upload-to-s3', async (job) => {
    const { mediaId, filePath } = job.data;
    console.log(`Processing S3 upload for media: ${mediaId}`);
    
    try {
        const media = await Media.findById(mediaId);
        if (!media) {
            throw new Error('Media not found');
        }

        // Generate S3 key
        const s3Key = fileService.generateFileName(media.originalname, media.user.toString(), 'media');
        
        // Upload to S3
        const file = {
            path: filePath,
            mimetype: media.mimetype
        };
        
        const uploadResult = await fileService.uploadToS3(file, s3Key);
        
        // Update media record
        media.url = uploadResult.url;
        media.s3_key = uploadResult.key;
        media.s3_bucket = uploadResult.bucket;
        media.storage_type = 's3';
        media.status = 'ready';
        await media.save();

        // Delete local file after successful upload
        await fileService.deleteLocalFile(filePath);

        return { mediaId, s3Url: uploadResult.url };
    } catch (error) {
        console.error('Failed to upload to S3:', error);
        
        // Update media status to error
        await Media.findByIdAndUpdate(mediaId, { status: 'error' });
        throw error;
    }
});

// Process media metadata extraction
mediaQueue.process('extract-metadata', async (job) => {
    const { mediaId, filePath } = job.data;
    console.log(`Processing metadata extraction for media: ${mediaId}`);
    
    try {
        const media = await Media.findById(mediaId);
        if (!media) {
            throw new Error('Media not found');
        }

        let metadata = {};

        // Extract image metadata
        if (media.mimetype.startsWith('image/')) {
            const imageMetadata = await sharp(filePath).metadata();
            metadata = {
                width: imageMetadata.width,
                height: imageMetadata.height,
                format: imageMetadata.format,
                colorSpace: imageMetadata.space,
                hasAlpha: imageMetadata.hasAlpha,
                density: imageMetadata.density
            };
        }

        // Update media record with metadata
        Object.assign(media, metadata);
        await media.save();

        return { mediaId, metadata };
    } catch (error) {
        console.error('Failed to extract metadata:', error);
        throw error;
    }
});

// Helper functions to add jobs
const addImageOptimizationJob = async (mediaId, filePath, options = {}) => {
    return await mediaQueue.add('optimize-image', { mediaId, filePath, quality: options.quality }, {
        delay: options.delay || 1000,
        attempts: options.attempts || 3,
        ...options
    });
};

const addS3UploadJob = async (mediaId, filePath, options = {}) => {
    return await mediaQueue.add('upload-to-s3', { mediaId, filePath }, {
        delay: options.delay || 0,
        attempts: options.attempts || 3,
        ...options
    });
};

const addMetadataExtractionJob = async (mediaId, filePath, options = {}) => {
    return await mediaQueue.add('extract-metadata', { mediaId, filePath }, {
        delay: options.delay || 0,
        attempts: options.attempts || 3,
        ...options
    });
};

module.exports = {
    mediaQueue,
    addImageOptimizationJob,
    addS3UploadJob,
    addMetadataExtractionJob
};