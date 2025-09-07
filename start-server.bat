@echo off
echo Starting Gecko Backend Server...
echo.

REM Check if .env file exists
if not exist ".env" (
    echo Warning: .env file not found. Creating from template...
    copy ".env.example" ".env"
    echo Please edit .env file with your configuration.
    echo.
)

REM Check if MongoDB is running (Windows)
echo Checking MongoDB status...
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo ✅ MongoDB is running
) else (
    echo ⚠️  MongoDB is not running. Please start MongoDB first:
    echo    - Windows Service: net start MongoDB
    echo    - Manual: mongod --dbpath=C:\data\db
    echo    - Docker: docker run -d -p 27017:27017 mongo:latest
    echo.
    echo The server will start anyway, but database features will not work.
    echo.
)

echo Checking for processes using port 3000...

:: Check if port 3000 is in use
netstat -ano | findstr :3000 > nul
if %errorlevel% equ 0 (
    echo Port 3000 is in use. Finding process...
    
    :: Get the PID of the process using port 3000
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
        echo Killing process with PID: %%a
        taskkill /PID %%a /F > nul 2>&1
        if %errorlevel% equ 0 (
            echo Process killed successfully.
        ) else (
            echo Failed to kill process %%a. You may need to run as administrator.
        )
    )
) else (
    echo Port 3000 is available.
)

echo.
echo Starting the server...
npm run dev

echo.
echo Server stopped. Press any key to exit...
pause >nul