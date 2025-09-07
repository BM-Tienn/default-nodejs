@echo off
echo 🚀 Setting up Simplified Backend...

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ Node.js and npm are installed

REM Install dependencies
echo 📦 Installing dependencies...
npm install

REM Create directories
echo 📁 Creating directories...
if not exist "public\uploads\images" mkdir "public\uploads\images"
if not exist "public\uploads\files" mkdir "public\uploads\files"
if not exist "logs" mkdir "logs"

REM Copy environment file if it doesn't exist
if not exist ".env" (
    echo ⚙️ Creating .env file...
    copy ".env.example" ".env"
    echo 📝 Please edit .env file with your configuration
) else (
    echo ⚙️ .env file already exists
)

echo ✅ Setup completed!
echo.
echo Next steps:
echo 1. Edit .env file with your configuration
echo 2. Make sure MongoDB is running
echo 3. Run 'npm run dev' to start development server
echo 4. Visit http://localhost:3000 to see the API
echo.
echo Default admin credentials:
echo Email: admin@example.com
echo Password: admin123
echo ⚠️  Please change these in production!
echo.
pause