const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let driveClient = null;
let auth = null;

const initGoogleDrive = () => {
    try {
        // Check if Google Drive credentials are configured
        if (!process.env.GOOGLE_DRIVE_CLIENT_ID || !process.env.GOOGLE_DRIVE_CLIENT_SECRET) {
            console.warn('Warning: Google Drive credentials not configured. Google Drive will not be available.');
            return null;
        }

        // Initialize auth with OAuth2
        auth = new google.auth.OAuth2(
            process.env.GOOGLE_DRIVE_CLIENT_ID,
            process.env.GOOGLE_DRIVE_CLIENT_SECRET,
            process.env.GOOGLE_DRIVE_REDIRECT_URI || 'urn:ietf:wg:oauth:2.0:oob'
        );

        // Set credentials if refresh token is available
        if (process.env.GOOGLE_DRIVE_REFRESH_TOKEN) {
            auth.setCredentials({
                refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN
            });
        }

        // Alternative: Use service account if configured
        if (process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_PATH) {
            const serviceAccountPath = path.resolve(process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_PATH);
            if (fs.existsSync(serviceAccountPath)) {
                auth = new google.auth.GoogleAuth({
                    keyFile: serviceAccountPath,
                    scopes: ['https://www.googleapis.com/auth/drive']
                });
            }
        } else if (process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_KEY) {
            // Use service account key from environment variable
            const serviceAccountKey = JSON.parse(process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_KEY);
            auth = new google.auth.GoogleAuth({
                credentials: serviceAccountKey,
                scopes: ['https://www.googleapis.com/auth/drive']
            });
        }

        // Initialize Drive API client
        driveClient = google.drive({ version: 'v3', auth });

        console.log('Google Drive client initialized successfully');
        return driveClient;
    } catch (error) {
        console.error('Google Drive initialization error:', error.message);
        return null;
    }
};

const getDriveClient = () => {
    if (!driveClient) {
        return initGoogleDrive();
    }
    return driveClient;
};

// Helper function to get auth URL for OAuth2 flow
const getAuthUrl = () => {
    if (!auth || !auth.generateAuthUrl) {
        console.error('OAuth2 auth not initialized');
        return null;
    }

    const authUrl = auth.generateAuthUrl({
        access_type: 'offline',
        scope: ['https://www.googleapis.com/auth/drive']
    });

    return authUrl;
};

// Helper function to get tokens from authorization code
const getTokensFromCode = async (code) => {
    try {
        if (!auth || !auth.getToken) {
            throw new Error('OAuth2 auth not initialized');
        }

        const { tokens } = await auth.getToken(code);
        auth.setCredentials(tokens);
        
        return tokens;
    } catch (error) {
        console.error('Error getting tokens from code:', error.message);
        throw error;
    }
};

// Helper function to upload file to Google Drive
const uploadFile = async (fileBuffer, fileName, mimeType, parentFolderId = null) => {
    try {
        const drive = getDriveClient();
        if (!drive) {
            throw new Error('Google Drive client not initialized');
        }

        const fileMetadata = {
            name: fileName,
            parents: parentFolderId ? [parentFolderId] : undefined
        };

        const media = {
            mimeType: mimeType,
            body: fileBuffer
        };

        const response = await drive.files.create({
            resource: fileMetadata,
            media: media,
            fields: 'id, name, webViewLink, webContentLink'
        });

        return response.data;
    } catch (error) {
        console.error('Error uploading file to Google Drive:', error.message);
        throw error;
    }
};

// Helper function to delete file from Google Drive
const deleteFile = async (fileId) => {
    try {
        const drive = getDriveClient();
        if (!drive) {
            throw new Error('Google Drive client not initialized');
        }

        await drive.files.delete({
            fileId: fileId
        });

        return true;
    } catch (error) {
        console.error('Error deleting file from Google Drive:', error.message);
        throw error;
    }
};

// Helper function to create folder in Google Drive
const createFolder = async (folderName, parentFolderId = null) => {
    try {
        const drive = getDriveClient();
        if (!drive) {
            throw new Error('Google Drive client not initialized');
        }

        const fileMetadata = {
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder',
            parents: parentFolderId ? [parentFolderId] : undefined
        };

        const response = await drive.files.create({
            resource: fileMetadata,
            fields: 'id, name'
        });

        return response.data;
    } catch (error) {
        console.error('Error creating folder in Google Drive:', error.message);
        throw error;
    }
};

// Helper function to list files in Google Drive
const listFiles = async (parentFolderId = null, pageSize = 10) => {
    try {
        const drive = getDriveClient();
        if (!drive) {
            throw new Error('Google Drive client not initialized');
        }

        const query = parentFolderId ? `'${parentFolderId}' in parents` : '';

        const response = await drive.files.list({
            q: query,
            pageSize: pageSize,
            fields: 'nextPageToken, files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink)'
        });

        return response.data;
    } catch (error) {
        console.error('Error listing files from Google Drive:', error.message);
        throw error;
    }
};

module.exports = {
    initGoogleDrive,
    getDriveClient,
    getAuthUrl,
    getTokensFromCode,
    uploadFile,
    deleteFile,
    createFolder,
    listFiles,
    driveClient: getDriveClient()
};