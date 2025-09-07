#!/bin/bash

echo "Starting Gecko Backend Server..."
echo ""

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "Warning: .env file not found. Creating from template..."
    cp ".env.example" ".env"
    echo "Please edit .env file with your configuration."
    echo ""
fi

# Check if MongoDB is running
echo "Checking MongoDB status..."
if pgrep mongod > /dev/null; then
    echo "✅ MongoDB is running"
elif systemctl is-active --quiet mongod; then
    echo "✅ MongoDB service is running"
else
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   - Ubuntu/Debian: sudo systemctl start mongod"
    echo "   - macOS: brew services start mongodb-community"
    echo "   - Docker: docker run -d -p 27017:27017 mongo:latest"
    echo ""
    echo "The server will start anyway, but database features will not work."
    echo ""
fi

echo "Checking for processes using port 3000..."

# Check if port 3000 is in use
PID=$(lsof -ti:3000)

if [ ! -z "$PID" ]; then
    echo "Port 3000 is in use by process $PID. Killing it..."
    kill -9 $PID
    
    if [ $? -eq 0 ]; then
        echo "Process killed successfully."
    else
        echo "Failed to kill process. You may need to run with sudo."
        exit 1
    fi
else
    echo "Port 3000 is available."
fi

echo ""
echo "Starting the server..."
npm run dev