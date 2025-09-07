const socketIO = require("socket.io");
require('dotenv').config();

let io = null;

const initSocketIO = () => {
    try {
        if (process.env.ENABLE_SOCKET_IO !== 'true') {
            console.log('Socket.IO is disabled via environment variable');
            return null;
        }

        io = socketIO({
            cors: {
                origin: process.env.SOCKET_CORS_ORIGIN || "*",
                methods: ["GET", "POST"]
            }
        });

        io.on("connection", (socket) => {
            console.log("Client connected:", socket.id);

            socket.on("disconnect", () => {
                console.log("Client disconnected:", socket.id);
            });

            // Basic event handlers
            socket.on("join_room", (room) => {
                socket.join(room);
                console.log(`Client ${socket.id} joined room: ${room}`);
            });

            socket.on("leave_room", (room) => {
                socket.leave(room);
                console.log(`Client ${socket.id} left room: ${room}`);
            });
        });

        console.log('Socket.IO initialized successfully');
        return io;
    } catch (error) {
        console.error('Socket.IO initialization error:', error.message);
        return null;
    }
};

const getIO = () => {
    if (!io) {
        return initSocketIO();
    }
    return io;
};

module.exports = getIO();