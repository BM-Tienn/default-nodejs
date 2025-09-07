const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

// Middleware to check if user is authenticated
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                error: 'Authentication required',
                message: req.__('auth.required') || 'Please provide a valid token'
            });
        }

        const token = authHeader.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ 
                error: 'Authentication required',
                message: req.__('auth.token_missing') || 'Token is missing'
            });
        }

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
        
        // Find user
        const user = await User.findById(decoded.sub).populate('role');
        
        if (!user) {
            return res.status(401).json({ 
                error: 'User not found',
                message: req.__('auth.user_not_found') || 'User not found'
            });
        }

        // Check if user is active
        if (user.active !== 1) {
            return res.status(401).json({ 
                error: 'Account inactive',
                message: req.__('auth.account_inactive') || 'Account is not active'
            });
        }

        // Check if email is verified
        if (user.verify_email !== 1) {
            return res.status(401).json({ 
                error: 'Email not verified',
                message: req.__('auth.email_not_verified') || 'Please verify your email'
            });
        }

        // Add user to request object
        req.user = user;
        req.token = token;
        
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                error: 'Invalid token',
                message: req.__('auth.invalid_token') || 'Token is invalid'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                error: 'Token expired',
                message: req.__('auth.token_expired') || 'Token has expired'
            });
        }
        
        console.error('Authentication error:', error);
        return res.status(500).json({ 
            error: 'Authentication error',
            message: req.__('auth.error') || 'Authentication failed'
        });
    }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ 
            error: 'Authentication required',
            message: req.__('auth.required') || 'Please authenticate first'
        });
    }

    if (req.user.type !== 'admin') {
        return res.status(403).json({ 
            error: 'Admin access required',
            message: req.__('auth.admin_required') || 'Admin privileges required'
        });
    }

    next();
};

// Middleware to check if user owns resource or is admin
const requireOwnershipOrAdmin = (resourceUserField = 'user') => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                error: 'Authentication required',
                message: req.__('auth.required') || 'Please authenticate first'
            });
        }

        // Admin can access any resource
        if (req.user.type === 'admin') {
            return next();
        }

        // Check ownership based on resource
        const resourceUserId = req.resource?.[resourceUserField] || req.params.userId;
        
        if (resourceUserId && resourceUserId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ 
                error: 'Access denied',
                message: req.__('auth.access_denied') || 'You can only access your own resources'
            });
        }

        next();
    };
};

// Optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(); // Continue without authentication
        }

        const token = authHeader.split(' ')[1];
        
        if (!token) {
            return next(); // Continue without authentication
        }

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
        
        // Find user
        const user = await User.findById(decoded.sub).populate('role');
        
        if (user && user.active === 1 && user.verify_email === 1) {
            req.user = user;
            req.token = token;
        }
        
        next();
    } catch (error) {
        // Ignore authentication errors in optional auth
        next();
    }
};

module.exports = {
    authenticate,
    requireAdmin,
    requireOwnershipOrAdmin,
    optionalAuth
};