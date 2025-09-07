const { body } = require('express-validator');
const { handleValidationErrors } = require('./baseValidator');

// Media upload validation
const validateMediaUpload = [
    body('title')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Title must not exceed 200 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description must not exceed 1000 characters'),
    body('tags')
        .optional()
        .isArray()
        .withMessage('Tags must be an array'),
    body('category')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Category must not exceed 50 characters'),
    body('alt_text')
        .optional()
        .trim()
        .isLength({ max: 255 })
        .withMessage('Alt text must not exceed 255 characters'),
    handleValidationErrors
];

// Media update validation
const validateMediaUpdate = [
    body('title')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Title must not exceed 200 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description must not exceed 1000 characters'),
    body('tags')
        .optional()
        .isArray()
        .withMessage('Tags must be an array'),
    body('category')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Category must not exceed 50 characters'),
    body('alt_text')
        .optional()
        .trim()
        .isLength({ max: 255 })
        .withMessage('Alt text must not exceed 255 characters'),
    handleValidationErrors
];

module.exports = {
    validateMediaUpload,
    validateMediaUpdate
};