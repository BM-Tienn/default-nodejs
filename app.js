const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const i18n = require('i18n');
const bodyParser = require('body-parser');

require('dotenv').config();

// Conditional imports and connections
let mongodb, firebase, socketIO;

// Connect MongoDB if configured
if (process.env.DB_URL) {
    mongodb = require('./config/mongodb');
    console.log('MongoDB connection initialized');
}

// Initialize Firebase if configured
if (process.env.FIREBASE_CONFIG_PATH || (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY)) {
    firebase = require('./config/firebase');
    firebase.init();
    console.log('Firebase initialized');
}

// Initialize Socket.IO if enabled
if (process.env.ENABLE_SOCKET_IO === 'true') {
    socketIO = require('./config/socket_io');
    console.log('Socket.IO initialized');
}

const app = express();

// Add Socket.IO to app if enabled
if (socketIO) {
    app.io = socketIO;
}

// CORS
app.use(cors());

// Configure i18n
i18n.configure({
    locales: ['en', 'vi'],
    directory: __dirname + '/locales',
    defaultLocale: 'en',
    queryParameter: 'lang',
    register: global,
});

// Use i18n middleware
app.use(i18n.init);

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// HTTP logger (only in development)
if (process.env.NODE_ENV !== 'production') {
    app.use(morgan('combined'));
}

// Body parser
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json({ limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
    const mongoose = require('mongoose');
    const mongodbStatus = mongodb && mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        services: {
            mongodb: {
                configured: !!mongodb,
                status: mongodbStatus,
                url: process.env.DB_URL ? process.env.DB_URL.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@') : 'not configured'
            },
            firebase: {
                configured: !!firebase,
                status: firebase ? 'initialized' : 'not configured'
            },
            socketio: {
                configured: !!socketIO,
                status: socketIO ? 'initialized' : 'not configured'
            },
            google_drive: {
                configured: !!(process.env.GOOGLE_DRIVE_CLIENT_ID && process.env.GOOGLE_DRIVE_CLIENT_SECRET),
                status: (process.env.GOOGLE_DRIVE_CLIENT_ID && process.env.GOOGLE_DRIVE_CLIENT_SECRET) ? 'configured' : 'not configured'
            }
        },
        environment: process.env.NODE_ENV || 'development'
    });
});

// Routes
const authRoute = require('./src/routes/authRoute');
const userRoute = require('./src/routes/userRoute');
const mediaRoute = require('./src/routes/mediaRoute');

// API Routes
const apiPrefix = process.env.APP_URL_PREFIX || '';
app.use(apiPrefix + '/auth', authRoute);
app.use(apiPrefix + '/user', userRoute);
app.use(apiPrefix + '/media', mediaRoute);

// Default route
app.get('/', (req, res) => {
    res.json({ 
        message: 'Simplified Backend API',
        version: '1.0.0',
        endpoints: [
            apiPrefix + '/auth',
            apiPrefix + '/user', 
            apiPrefix + '/media',
            '/health'
        ]
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3000;

// Only start server if this file is run directly (not imported)
if (require.main === module) {
    const server = app.listen(PORT, () => {
        console.log('\n✨ Gecko Backend API Server Started! ✨');
        console.log(`✅ Server running on: http://localhost:${PORT}`);
        console.log(`⚙️  Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`❓ API Documentation: http://localhost:${PORT}/health`);
        
        // Show service status
        const mongoose = require('mongoose');
        const dbStatus = mongodb && mongoose.connection.readyState === 1 ? '✅ Connected' : '❌ Disconnected';
        console.log(`\n📋 Service Status:`);
        console.log(`   Database (MongoDB): ${dbStatus}`);
        console.log(`   Firebase: ${firebase ? '✅ Configured' : '❌ Not configured'}`);
        console.log(`   Socket.IO: ${socketIO ? '✅ Enabled' : '❌ Disabled'}`);
        console.log(`   Google Drive: ${(process.env.GOOGLE_DRIVE_CLIENT_ID && process.env.GOOGLE_DRIVE_CLIENT_SECRET) ? '✅ Configured' : '❌ Not configured'}`);
        
        if (!mongodb || mongoose.connection.readyState !== 1) {
            console.log('\n⚠️  Database Warning:');
            console.log('   MongoDB is not connected. To fix this:');
            console.log('   1. Install MongoDB: https://www.mongodb.com/try/download/community');
            console.log('   2. Start MongoDB service');
            console.log('   3. Or use Docker: docker run -d -p 27017:27017 mongo:latest');
            console.log('   4. Update DB_URL in .env file if needed');
        }
        
        console.log('\n🚀 Ready for requests!');
        console.log('\n' + '='.repeat(50));
    });

    // Handle port in use error
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`\n❌ Port ${PORT} is already in use.`);
            console.error('Solutions:');
            console.error('1. Use a different port: PORT=3001 npm run dev');
            console.error('2. Stop the existing server');
            console.error('3. Run the start-server script to auto-kill existing processes');
            process.exit(1);
        } else {
            console.error('Server error:', err);
            process.exit(1);
        }
    });
}

module.exports = app;