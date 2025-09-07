const { body, validationResult, param, query } = require('express-validator');

// Helper function to handle validation results
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Validation failed',
            message: req.__('validation.failed') || 'Please check your input',
            details: errors.array()
        });
    }
    next();
};

// Common validation rules
const validateEmail = body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address');

const validatePassword = body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number');

const validateName = body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters');

const validateObjectId = (field) => 
    param(field)
        .isMongoId()
        .withMessage(`Invalid ${field} ID format`);

// Pagination validation
const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    handleValidationErrors
];

// Search validation
const validateSearch = [
    query('search')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Search term must not exceed 100 characters'),
    handleValidationErrors
];

module.exports = {
    handleValidationErrors,
    validateEmail,
    validatePassword,
    validateName,
    validateObjectId,
    validatePagination,
    validateSearch
};