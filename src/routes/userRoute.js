const express = require('express');
const router = express.Router();

const userController = require('../controllers/UserController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validateUserUpdate, validateObjectId } = require('../middleware/validation');
const { imageUpload } = require('../../config/upload');

// Protected routes (require authentication)
router.get('/profile', authenticate, userController.getUserById);
router.put('/profile', authenticate, validateUserUpdate, userController.updateProfile);
router.post('/change-password', authenticate, userController.changePassword);
router.post('/avatar', authenticate, imageUpload.single('avatar'), userController.uploadAvatar);

// Admin only routes
router.get('/', authenticate, requireAdmin, userController.getUsers);
router.get('/stats', authenticate, requireAdmin, userController.getUserStats);
router.get('/:id', authenticate, requireAdmin, validateObjectId('id'), userController.getUserById);
router.put('/:id', authenticate, requireAdmin, validateObjectId('id'), validateUserUpdate, userController.updateUser);
router.delete('/:id', authenticate, requireAdmin, validateObjectId('id'), userController.deleteUser);

module.exports = router;