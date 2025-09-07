const { body } = require('express-validator');
const { handleValidationErrors, validateName } = require('./baseValidator');

// User profile update validation
const validateUserUpdate = [
    validateName.optional(),
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    body('bio')
        .optional()
        .isLength({ max: 500 })
        .withMessage('Bio must not exceed 500 characters'),
    body('language')
        .optional()
        .isIn(['en', 'vi'])
        .withMessage('Language must be either en or vi'),
    handleValidationErrors
];

// Admin user update validation
const validateAdminUserUpdate = [
    validateName.optional(),
    body('email')
        .optional()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    body('bio')
        .optional()
        .isLength({ max: 500 })
        .withMessage('Bio must not exceed 500 characters'),
    body('type')
        .optional()
        .isIn(['user', 'admin'])
        .withMessage('User type must be either user or admin'),
    body('active')
        .optional()
        .isInt({ min: 0, max: 1 })
        .withMessage('Active status must be 0 or 1'),
    body('verify_email')
        .optional()
        .isInt({ min: 0, max: 1 })
        .withMessage('Email verification status must be 0 or 1'),
    handleValidationErrors
];

module.exports = {
    validateUserUpdate,
    validateAdminUserUpdate
};