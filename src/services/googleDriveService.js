const googleDriveConfig = require('../../config/google_drive');
const path = require('path');
const { Readable } = require('stream');

class GoogleDriveService {
    constructor() {
        this.drive = null;
        this.init();
    }

    init() {
        this.drive = googleDriveConfig.getDriveClient();
    }

    /**
     * Upload file to Google Drive
     * @param {Buffer|Readable} fileData - File data as buffer or readable stream
     * @param {string} fileName - Name of the file
     * @param {string} mimeType - MIME type of the file
     * @param {string} parentFolderId - Parent folder ID (optional)
     * @returns {Object} File information
     */
    async uploadFile(fileData, fileName, mimeType, parentFolderId = null) {
        try {
            if (!this.drive) {
                throw new Error('Google Drive client not initialized');
            }

            // Convert buffer to stream if needed
            let fileStream = fileData;
            if (Buffer.isBuffer(fileData)) {
                fileStream = Readable.from(fileData);
            }

            const result = await googleDriveConfig.uploadFile(
                fileStream,
                fileName,
                mimeType,
                parentFolderId || process.env.GOOGLE_DRIVE_FOLDER_ID
            );

            return {
                success: true,
                fileId: result.id,
                fileName: result.name,
                webViewLink: result.webViewLink,
                webContentLink: result.webContentLink
            };
        } catch (error) {
            console.error('Google Drive upload error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Delete file from Google Drive
     * @param {string} fileId - File ID to delete
     * @returns {Object} Success status
     */
    async deleteFile(fileId) {
        try {
            if (!this.drive) {
                throw new Error('Google Drive client not initialized');
            }

            await googleDriveConfig.deleteFile(fileId);
            
            return {
                success: true,
                message: 'File deleted successfully'
            };
        } catch (error) {
            console.error('Google Drive delete error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Create folder in Google Drive
     * @param {string} folderName - Name of the folder
     * @param {string} parentFolderId - Parent folder ID (optional)
     * @returns {Object} Folder information
     */
    async createFolder(folderName, parentFolderId = null) {
        try {
            if (!this.drive) {
                throw new Error('Google Drive client not initialized');
            }

            const result = await googleDriveConfig.createFolder(
                folderName,
                parentFolderId || process.env.GOOGLE_DRIVE_FOLDER_ID
            );

            return {
                success: true,
                folderId: result.id,
                folderName: result.name
            };
        } catch (error) {
            console.error('Google Drive create folder error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * List files in Google Drive
     * @param {string} parentFolderId - Parent folder ID (optional)
     * @param {number} pageSize - Number of files to return (default: 10)
     * @returns {Object} List of files
     */
    async listFiles(parentFolderId = null, pageSize = 10) {
        try {
            if (!this.drive) {
                throw new Error('Google Drive client not initialized');
            }

            const result = await googleDriveConfig.listFiles(
                parentFolderId || process.env.GOOGLE_DRIVE_FOLDER_ID,
                pageSize
            );

            return {
                success: true,
                files: result.files,
                nextPageToken: result.nextPageToken
            };
        } catch (error) {
            console.error('Google Drive list files error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get download link for a file
     * @param {string} fileId - File ID
     * @returns {Object} Download information
     */
    async getDownloadLink(fileId) {
        try {
            if (!this.drive) {
                throw new Error('Google Drive client not initialized');
            }

            const response = await this.drive.files.get({
                fileId: fileId,
                fields: 'id, name, mimeType, webViewLink, webContentLink'
            });

            return {
                success: true,
                file: response.data
            };
        } catch (error) {
            console.error('Google Drive get download link error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Share file with specific permissions
     * @param {string} fileId - File ID
     * @param {string} email - Email to share with (optional)
     * @param {string} role - Role (reader, writer, commenter)
     * @param {string} type - Type (user, anyone, domain)
     * @returns {Object} Share status
     */
    async shareFile(fileId, email = null, role = 'reader', type = 'anyone') {
        try {
            if (!this.drive) {
                throw new Error('Google Drive client not initialized');
            }

            const permission = {
                type: type,
                role: role
            };

            if (email && type === 'user') {
                permission.emailAddress = email;
            }

            const response = await this.drive.permissions.create({
                fileId: fileId,
                resource: permission
            });

            return {
                success: true,
                permissionId: response.data.id
            };
        } catch (error) {
            console.error('Google Drive share file error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get OAuth authorization URL for user consent
     * @returns {string} Authorization URL
     */
    getAuthorizationUrl() {
        return googleDriveConfig.getAuthUrl();
    }

    /**
     * Exchange authorization code for tokens
     * @param {string} code - Authorization code
     * @returns {Object} Tokens
     */
    async exchangeCodeForTokens(code) {
        try {
            const tokens = await googleDriveConfig.getTokensFromCode(code);
            return {
                success: true,
                tokens: tokens
            };
        } catch (error) {
            console.error('Google Drive token exchange error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Check if Google Drive is available
     * @returns {boolean} Availability status
     */
    isAvailable() {
        return !!this.drive;
    }
}

module.exports = new GoogleDriveService();