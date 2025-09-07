const express = require('express');
const router = express.Router();

const authController = require('../controllers/AuthController');
const { 
    validateRegistration,
    validateLogin,
    validatePasswordReset,
    validatePasswordUpdate,
    validateEmailVerification
} = require('../middleware/validation');
const { authenticate } = require('../middleware/auth');

// Public routes
router.post('/register', validateRegistration, authController.register);
router.post('/verify-email', validateEmailVerification, authController.verifyEmail);
router.post('/login', validateLogin, authController.login);
router.post('/social-login', authController.socialLogin);
router.post('/forgot-password', validatePasswordReset, authController.requestPasswordReset);
router.post('/reset-password', validatePasswordUpdate, authController.resetPassword);

// Protected routes
router.get('/me', authenticate, authController.getCurrentUser);
router.post('/logout', authenticate, authController.logout);

module.exports = router;