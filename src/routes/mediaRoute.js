const express = require('express');
const router = express.Router();

const mediaController = require('../controllers/MediaController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validateMediaUpload, validateObjectId } = require('../middleware/validation');
const { imageUpload, fileUpload } = require('../../config/upload');

// Protected routes (require authentication)
router.post('/upload/image', authenticate, imageUpload.single('file'), validateMediaUpload, mediaController.uploadMedia);
router.post('/upload/file', authenticate, fileUpload.single('file'), validateMediaUpload, mediaController.uploadMedia);
router.get('/storage/status', authenticate, mediaController.getStorageStatus);
router.get('/', authenticate, mediaController.getMedia);
router.get('/categories', authenticate, mediaController.getCategories);
router.get('/stats', authenticate, mediaController.getMediaStats);
router.get('/:id', authenticate, validateObjectId('id'), mediaController.getMediaById);
router.put('/:id', authenticate, validateObjectId('id'), validateMediaUpload, mediaController.updateMedia);
router.delete('/:id', authenticate, validateObjectId('id'), mediaController.deleteMedia);

// Admin only routes
router.get('/admin/all', authenticate, requireAdmin, mediaController.getAllMedia);

module.exports = router;