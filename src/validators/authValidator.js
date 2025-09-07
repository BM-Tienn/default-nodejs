const { body } = require('express-validator');
const { handleValidationErrors, validateEmail, validatePassword, validateName } = require('./baseValidator');

// Registration validation
const validateRegistration = [
    validateName,
    validateEmail,
    validatePassword,
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    handleValidationErrors
];

// Login validation
const validateLogin = [
    validateEmail,
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    handleValidationErrors
];

// Password reset request validation
const validatePasswordReset = [
    validateEmail,
    handleValidationErrors
];

// Password update validation
const validatePasswordUpdate = [
    body('token')
        .notEmpty()
        .withMessage('Reset token is required'),
    validatePassword,
    handleValidationErrors
];

// Email verification validation
const validateEmailVerification = [
    body('token')
        .notEmpty()
        .withMessage('Verification token is required'),
    handleValidationErrors
];

// Social login validation
const validateSocialLogin = [
    body('provider')
        .isIn(['google', 'facebook'])
        .withMessage('Provider must be google or facebook'),
    body('access_token')
        .notEmpty()
        .withMessage('Access token is required'),
    handleValidationErrors
];

// Change password validation
const validateChangePassword = [
    body('current_password')
        .notEmpty()
        .withMessage('Current password is required'),
    body('new_password')
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
    handleValidationErrors
];

module.exports = {
    validateRegistration,
    validateLogin,
    validatePasswordReset,
    validatePasswordUpdate,
    validateEmailVerification,
    validateSocialLogin,
    validateChangePassword
};