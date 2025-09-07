const admin = require("firebase-admin");
require('dotenv').config();

let firebaseApp = null;

const init = () => {
    try {
        // Check if Firebase is already initialized
        if (firebaseApp) {
            return firebaseApp;
        }

        let serviceAccount = null;

        // Try to load from config file first
        if (process.env.FIREBASE_CONFIG_PATH) {
            try {
                serviceAccount = require(process.env.FIREBASE_CONFIG_PATH);
            } catch (error) {
                console.warn('Firebase config file not found:', process.env.FIREBASE_CONFIG_PATH);
            }
        }

        // Try to load from environment variables
        if (!serviceAccount && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY) {
            serviceAccount = {
                type: "service_account",
                project_id: process.env.FIREBASE_PROJECT_ID,
                private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
                private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                client_email: process.env.FIREBASE_CLIENT_EMAIL,
                client_id: process.env.FIREBASE_CLIENT_ID,
                auth_uri: "https://accounts.google.com/o/oauth2/auth",
                token_uri: "https://oauth2.googleapis.com/token",
                auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
                client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
            };
        }

        if (!serviceAccount) {
            console.warn('Warning: Firebase configuration not found. Firebase will not be initialized.');
            return null;
        }

        firebaseApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });

        console.log('Firebase initialized successfully');
        return firebaseApp;
    } catch (error) {
        console.error('Firebase initialization error:', error.message);
        return null;
    }
};

const getMessaging = () => {
    if (!firebaseApp) {
        console.warn('Firebase not initialized. Cannot get messaging.');
        return null;
    }
    return admin.messaging();
};

const getAuth = () => {
    if (!firebaseApp) {
        console.warn('Firebase not initialized. Cannot get auth.');
        return null;
    }
    return admin.auth();
};

module.exports = {
    init,
    messaging: getMessaging,
    auth: getAuth,
    admin: firebaseApp
};