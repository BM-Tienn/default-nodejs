# Gecko Backend API

A robust Node.js backend application built with Express and MongoDB, providing comprehensive features for user authentication, media management, real-time communication, and external service integrations.

## Features

### Core Features
- **JWT Authentication** - Secure user authentication with JSON Web Tokens
- **User Management** - Complete user registration, login, profile management with role-based access
- **Media Management** - Advanced file upload with local, S3, and Google Drive storage support
- **Internationalization** - Multi-language support (English/Vietnamese)
- **Input Validation** - Comprehensive request validation with Express Validator
- **Error Handling** - Structured error responses and logging
- **Background Processing** - Queue-based task processing with Bull
- **Cron Jobs** - Scheduled task execution
- **Email Services** - Transactional email support

### Optional Integrations (Environment-based)
- **MongoDB** - Primary database with Mongoose ODM
- **Firebase** - Push notifications and additional authentication
- **AWS S3** - Cloud file storage with presigned URLs
- **Google Drive** - Alternative cloud storage option
- **Socket.IO** - Real-time bidirectional communication
- **Redis** - Caching and queue management
- **Sharp** - High-performance image processing

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud)
- Redis (optional, for queue processing)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://gitlab.com/starfruit-jsc/gecko.git
   cd gecko
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment**
   ```bash
   # Create .env file from template (when available)
   # Or manually create .env with required variables
   ```

4. **Start the application**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Use helper scripts (Windows/Linux)**
   ```bash
   # Windows
   .\start-server.bat
   
   # Linux/Mac
   ./start-server.sh
   ```

The server will start on `http://localhost:3000` (or your configured PORT).

## Configuration

### Required Configuration
```env
# Server Configuration
PORT=3000
NODE_ENV=development
APP_URL_PREFIX=/api/v1
BASE_URL=http://localhost:3000

# Database (Required)
DB_URL=mongodb://localhost:27017/gecko-backend

# JWT Security (Required)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRE=7d
```

### Optional Service Configurations

#### AWS S3 Storage
```env
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
USE_S3_UPLOAD=true
```

#### Google Drive Storage
```env
GOOGLE_DRIVE_CLIENT_ID=your-client-id
GOOGLE_DRIVE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_REDIRECT_URI=your-redirect-uri
GOOGLE_DRIVE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_FOLDER_ID=your-folder-id
```

#### Firebase Integration
```env
# Option 1: Config file path
FIREBASE_CONFIG_PATH=./config/firebase-config.json

# Option 2: Direct environment variables
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email
```

#### Socket.IO Real-time Communication
```env
ENABLE_SOCKET_IO=true
SOCKET_CORS_ORIGIN=http://localhost:3000
```

#### Redis (for queues and caching)
```env
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your-redis-password
```

#### Email Service
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@yourdomain.com
```

## API Endpoints

### Authentication Routes
```
POST   /auth/register          - Register new user
POST   /auth/verify-email      - Verify email address
POST   /auth/login             - Login user
POST   /auth/social-login      - Social media login (Firebase)
POST   /auth/forgot-password   - Request password reset
POST   /auth/reset-password    - Reset password with token
GET    /auth/me               - Get current user profile
POST   /auth/logout           - Logout user
```

### User Management Routes
```
# User Profile
GET    /user/profile          - Get current user profile
PUT    /user/profile          - Update user profile
POST   /user/change-password  - Change password
POST   /user/avatar           - Upload user avatar

# Admin Only
GET    /user/                 - Get all users (paginated)
GET    /user/stats            - Get user statistics
GET    /user/:id              - Get user by ID
PUT    /user/:id              - Update user by ID
DELETE /user/:id              - Delete user by ID
```

### Media Management Routes
```
# File Upload
POST   /media/upload/image    - Upload image file (supports local, S3, Google Drive)
POST   /media/upload/file     - Upload any file type

# Media Management
GET    /media/                - Get user's media files (paginated)
GET    /media/storage/status  - Get storage service status
GET    /media/categories      - Get media categories
GET    /media/stats           - Get media usage statistics
GET    /media/:id             - Get media file by ID
PUT    /media/:id             - Update media metadata
DELETE /media/:id             - Delete media file

# Admin Only
GET    /media/admin/all       - Get all media files (admin view)
```

### System Routes
```
GET    /health                - Health check (shows service status)
GET    /                      - API information and available endpoints
```

## Authentication & Authorization

### User Roles
- **Admin**: Full system access, user management, all media access
- **User**: Standard user with personal media management

### Default Admin Setup
The application may create default admin credentials on first run. Check the user controller or setup scripts for details.

**Security Note:** Always change default credentials in production environments!

## Development

### Project Structure
```
├── config/                  # Configuration files
│   ├── mongodb.js          # Database connection
│   ├── firebase.js         # Firebase configuration
│   ├── aws_s3.js           # AWS S3 configuration
│   ├── google_drive.js     # Google Drive configuration
│   ├── socket_io.js        # Socket.IO configuration
│   └── upload.js           # File upload configuration
├── src/
│   ├── config/             # Application configuration
│   │   ├── cron.js         # Cron job configuration
│   │   ├── email.js        # Email service configuration
│   │   └── queue.js        # Queue configuration
│   ├── controllers/        # Request handlers
│   │   ├── AuthController.js
│   │   ├── MediaController.js
│   │   └── UserController.js
│   ├── jobs/               # Background jobs
│   │   └── cronService.js  # Scheduled tasks
│   ├── middleware/         # Custom middleware
│   │   ├── auth.js         # Authentication middleware
│   │   └── validation.js   # Validation middleware
│   ├── models/             # Database models
│   │   ├── mediaModel.js
│   │   ├── roleModel.js
│   │   └── userModel.js
│   ├── queues/             # Queue processors
│   │   ├── emailQueue.js
│   │   ├── mediaQueue.js
│   │   └── queueService.js
│   ├── routes/             # API route definitions
│   │   ├── authRoute.js
│   │   ├── mediaRoute.js
│   │   └── userRoute.js
│   ├── services/           # Business logic services
│   │   ├── authService.js
│   │   ├── emailService.js
│   │   ├── fileService.js
│   │   ├── googleDriveService.js
│   │   └── index.js
│   └── validators/         # Input validation
│       ├── authValidator.js
│       ├── baseValidator.js
│       ├── mediaValidator.js
│       └── userValidator.js
├── locales/                # Internationalization files
│   ├── en.json            # English translations
│   └── vi.json            # Vietnamese translations
├── app.js                  # Application entry point
├── package.json           # Dependencies and scripts
├── setup.bat              # Windows setup script
├── setup.sh               # Linux/Mac setup script
├── start-server.bat       # Windows server start script
└── start-server.sh        # Linux/Mac server start script
```

### Adding New Features

1. **Create Model** (if needed)
   ```javascript
   // src/models/yourModel.js
   const mongoose = require('mongoose');
   const mongoosePaginate = require('mongoose-paginate-v2');
   
   const schema = new mongoose.Schema({
     // Define your schema
   }, { timestamps: true });
   
   schema.plugin(mongoosePaginate);
   module.exports = mongoose.model('YourModel', schema);
   ```

2. **Create Validator**
   ```javascript
   // src/validators/yourValidator.js
   const { body } = require('express-validator');
   // Define validation rules
   ```

3. **Create Service** (business logic)
   ```javascript
   // src/services/yourService.js
   // Implement business logic and external integrations
   ```

4. **Create Controller**
   ```javascript
   // src/controllers/YourController.js
   // Handle HTTP requests and responses
   ```

5. **Create Routes**
   ```javascript
   // src/routes/yourRoute.js
   const { authenticate, requireAdmin } = require('../middleware/auth');
   const { validateYourData } = require('../middleware/validation');
   // Define your API endpoints
   ```

6. **Add to App**
   ```javascript
   // app.js
   const yourRoute = require('./src/routes/yourRoute');
   app.use(apiPrefix + '/your-endpoint', yourRoute);
   ```

### Testing

Test the API using tools like Postman, curl, or your preferred HTTP client.

Example requests:

**Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

**Get User Profile (with token):**
```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Upload Media:**
```bash
curl -X POST http://localhost:3000/media/upload/image \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@/path/to/image.jpg"
```

**Health Check:**
```bash
curl -X GET http://localhost:3000/health
```

## Deployment

### Environment Variables for Production
```env
NODE_ENV=production
PORT=3000
JWT_SECRET=your-strong-production-jwt-secret-32-chars-min
DB_URL=mongodb://your-production-db-url
BASE_URL=https://your-domain.com

# Add other production configurations as needed
# AWS, Firebase, Google Drive, Redis, Email, etc.
```

### PM2 Deployment
```bash
npm install -g pm2
pm2 start app.js --name "gecko-backend"
pm2 save
pm2 startup

# Monitor
pm2 monit
pm2 logs gecko-backend
```

### Docker Deployment
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
USER node
CMD ["node", "app.js"]
```

### Docker Compose
```yaml
version: '3.8'
services:
  backend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_URL=mongodb://mongo:27017/gecko
    depends_on:
      - mongo
      - redis
  
  mongo:
    image: mongo:5
    volumes:
      - mongo_data:/data/db
  
  redis:
    image: redis:alpine
    
volumes:
  mongo_data:
```

## Security Considerations

1. **Environment Security**
   - Use strong JWT secrets (minimum 32 characters)
   - Enable HTTPS in production
   - Use environment variables for all sensitive data
   - Never commit `.env` files to version control

2. **Authentication & Authorization**
   - Implement proper role-based access control
   - Use secure password hashing (bcrypt)
   - Implement token refresh strategies
   - Add rate limiting for auth endpoints

3. **File Upload Security**
   - Validate file types and sizes
   - Scan uploaded files for malware
   - Use secure storage with proper permissions
   - Implement download limits

4. **Database Security**
   - Use MongoDB authentication
   - Implement input sanitization
   - Use parameterized queries (Mongoose protection)
   - Regular database backups

5. **Infrastructure**
   - Regularly update dependencies
   - Monitor for security vulnerabilities
   - Use proper CORS configuration
   - Implement logging and monitoring
   - Use reverse proxy (nginx) in production

## Background Processing

The application supports background job processing using Bull queues:

- **Email Queue**: Handles transactional emails
- **Media Queue**: Processes uploaded files and image optimization
- **Cron Jobs**: Scheduled maintenance tasks

### Queue Management
```bash
# Monitor queues (if Bull Board is configured)
http://localhost:3000/admin/queues

# Redis CLI for queue inspection
redis-cli
> keys bull:*
```

## Internationalization

Supports multiple languages through i18n:
- English (`en`)
- Vietnamese (`vi`)

Add language parameter to requests:
```
GET /api/endpoint?lang=vi
```

## Real-time Features

Socket.IO integration for real-time communication:
- User notifications
- Live updates
- Real-time messaging

## External Integrations

### Supported Storage Providers
- **Local Storage**: Default file system storage
- **AWS S3**: Cloud storage with CDN support
- **Google Drive**: Alternative cloud storage

### Third-party Services
- **Firebase**: Authentication and push notifications
- **Email Services**: SMTP-based email delivery
- **Image Processing**: Sharp for optimization

## License

This project is licensed under the ISC License.

## Support

For issues and questions:
1. Check the project documentation
2. Review the GitLab repository issues
3. Contact the development team

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a merge request