// Import validators from the new validators folder
const { 
    validateRegistration,
    validateLogin,
    validatePasswordReset,
    validatePasswordUpdate,
    validateEmailVerification,
    validateSocialLogin,
    validateChangePassword
} = require('../validators/authValidator');

const {
    validateUserUpdate,
    validateAdminUserUpdate
} = require('../validators/userValidator');

const {
    validateMediaUpload,
    validateMediaUpdate
} = require('../validators/mediaValidator');

const {
    handleValidationErrors,
    validateEmail,
    validatePassword,
    validateName,
    validateObjectId,
    validatePagination,
    validateSearch
} = require('../validators/baseValidator');

// Legacy exports for backward compatibility
module.exports = {
    // Base validators
    handleValidationErrors,
    validateEmail,
    validatePassword,
    validateName,
    validateObjectId,
    validatePagination,
    validateSearch,
    
    // Auth validators
    validateRegistration,
    validateLogin,
    validatePasswordReset,
    validatePasswordUpdate,
    validateEmailVerification,
    validateSocialLogin,
    validateChangePassword,
    
    // User validators
    validateUserUpdate,
    validateAdminUserUpdate,
    
    // Media validators
    validateMediaUpload,
    validateMediaUpdate
};