const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const cookie = require('cookie');
const User = require('../models/User');
const Message = require('../models/Message');
const EVENTS = require('./events');

const initializeSocket = (server) => {
    const io = socketIo(server, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            methods: ['GET', 'POST'],
            credentials: true, // for cookies
        },
    });

    // Track online users. Map of userId -> socketId
    const onlineUsers = new Map();

    // Middleware for socket authentication
    io.use(async (socket, next) => {
        try {
            if (!socket.request.headers.cookie) {
                return next(new Error('Authentication Error: No cookies found'));
            }

            const cookies = cookie.parse(socket.request.headers.cookie);
            const token = cookies.jwt;

            if (!token) {
                return next(new Error('Authentication Error: Token missing'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey_change_in_production');
            const user = await User.findById(decoded.userId).select('-password');

            if (!user) {
                return next(new Error('Authentication Error: User not found'));
            }

            // Attack user object to socket
            socket.user = user;
            next();
        } catch (error) {
            console.error('Socket Auth Error:', error.message);
            next(new Error('Authentication Error'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.user.name} (${socket.id})`);

        // Add user to online users list
        onlineUsers.set(socket.user._id.toString(), socket.id);

        // Broadcast that a user came online to everyone
        io.emit(EVENTS.USER_ONLINE, Array.from(onlineUsers.keys()));

        // Automatically join the global room
        socket.join('global');

        // Join a specific room based on client request (for private chats or groups)
        socket.on(EVENTS.JOIN_ROOM, (roomId) => {
            // Leave previous rooms if necessary, or just join the new one.
            // Usually, you might want a user to be in 'global' + 'private_room' simultaneously
            socket.join(roomId);
            console.log(`User ${socket.user.name} joined room: ${roomId}`);
        });

        socket.on(EVENTS.LEAVE_ROOM, (roomId) => {
            socket.leave(roomId);
            console.log(`User ${socket.user.name} left room: ${roomId}`);
        });

        // Handle incoming messages
        socket.on(EVENTS.NEW_MESSAGE, async (data) => {
            try {
                const { roomId, content, receiverId } = data;

                // Validation
                if (!content || !content.trim()) {
                    return socket.emit(EVENTS.ERROR, { message: 'Message content cannot be empty' });
                }
                if (!roomId) {
                    return socket.emit(EVENTS.ERROR, { message: 'Room ID is required' });
                }

                // Save message to database
                const message = new Message({
                    sender: socket.user._id,
                    receiver: receiverId || null,
                    roomId,
                    content: content.trim(),
                });

                const savedMessage = await message.save();

                // Populate sender info to send it back
                await savedMessage.populate('sender', 'name email _id');

                // Broadcast the message to the specific room
                io.to(roomId).emit(EVENTS.RECEIVE_MESSAGE, savedMessage);

            } catch (error) {
                console.error('New message error:', error);
                socket.emit(EVENTS.ERROR, { message: 'Failed to send message' });
            }
        });

        // Handle Typing indicators
        socket.on(EVENTS.USER_TYPING, ({ roomId }) => {
            socket.to(roomId).emit(EVENTS.USER_TYPING, {
                userId: socket.user._id.toString(),
                name: socket.user.name,
                roomId
            });
        });

        socket.on(EVENTS.USER_STOP_TYPING, ({ roomId }) => {
            socket.to(roomId).emit(EVENTS.USER_STOP_TYPING, {
                userId: socket.user._id.toString(),
                roomId
            });
        });

        // Disconnect event
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.user.name} (${socket.id})`);

            // Remove from online users
            onlineUsers.delete(socket.user._id.toString());

            // Broadcast that user went offline
            io.emit(EVENTS.USER_OFFLINE, Array.from(onlineUsers.keys()));
        });
    });

    return io;
};

module.exports = initializeSocket;
