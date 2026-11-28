const User = require('../models/User');

/**
 * Meeting Socket Handler
 * Handles real-time signaling for WebRTC and Chat
 */
const setupMeetingSocket = (io) => {
    const meetingNamespace = io.of('/meeting');

    meetingNamespace.on('connection', (socket) => {
        console.log(`User connected to meeting socket: ${socket.id}`);

        socket.on('join-room', async ({ roomId, username, userId }) => {
            console.log(`User ${username} (${userId}) joining room: ${roomId}`);
            
            // Update User Status in DB and broadcast
            try {
                const user = await User.findByPk(userId);
                if (user) {
                    user.status = 'Meeting';
                    await user.save();
                    io.emit('status-updated', { userId, status: 'Meeting', lastSeen: user.lastSeen });
                }
            } catch (err) {
                console.error('Error updating status to Meeting:', err);
            }

            socket.join(roomId);
            socket.roomId = roomId;
            socket.username = username;
            socket.userId = userId;

            // Notify others in the room
            socket.to(roomId).emit('user-joined', {
                socketId: socket.id,
                username,
                userId
            });

            // Send list of current users in room to the new user
            const usersInRoom = [];
            const sockets = meetingNamespace.adapter.rooms.get(roomId);
            if (sockets) {
                for (const socketId of sockets) {
                    if (socketId !== socket.id) {
                        const s = meetingNamespace.sockets.get(socketId);
                        usersInRoom.push({
                            socketId: s.id,
                            username: s.username,
                            userId: s.userId
                        });
                    }
                }
            }
            socket.emit('all-users', usersInRoom);
        });

        // WebRTC Signaling: Offer
        socket.on('offer', ({ target, caller, sdp }) => {
            meetingNamespace.to(target).emit('offer', {
                caller,
                sdp,
                from: socket.id,
                username: socket.username
            });
        });

        // WebRTC Signaling: Answer
        socket.on('answer', ({ target, sdp }) => {
            meetingNamespace.to(target).emit('answer', {
                sdp,
                from: socket.id
            });
        });

        // WebRTC Signaling: ICE Candidate
        socket.on('ice-candidate', ({ target, candidate }) => {
            meetingNamespace.to(target).emit('ice-candidate', {
                candidate,
                from: socket.id
            });
        });

        // Chat: Send Message
        socket.on('send-message', ({ roomId, message, username, timestamp }) => {
            meetingNamespace.to(roomId).emit('receive-message', {
                message,
                username,
                timestamp,
                from: socket.id
            });
        });

        // Feature: Raise Hand
        socket.on('raise-hand', ({ roomId, username }) => {
            meetingNamespace.to(roomId).emit('user-raised-hand', {
                socketId: socket.id,
                username
            });
        });

        // Feature: Toggle Media (Audio/Video status updates if needed)
        socket.on('toggle-media', ({ roomId, type, enabled }) => {
            socket.to(roomId).emit('user-media-toggled', {
                socketId: socket.id,
                type,
                enabled
            });
        });

        socket.on('disconnecting', async () => {
            if (socket.roomId) {
                socket.to(socket.roomId).emit('user-left', {
                    socketId: socket.id,
                    username: socket.username
                });

                // Revert status to Online/lastManualStatus when leaving meeting
                try {
                    const user = await User.findByPk(socket.userId);
                    if (user && user.status === 'Meeting') {
                        user.status = user.lastManualStatus || 'Online';
                        await user.save();
                        io.emit('status-updated', { 
                            userId: socket.userId, 
                            status: user.status, 
                            lastSeen: user.lastSeen 
                        });
                    }
                } catch (err) {
                    console.error('Error reverting meeting status:', err);
                }
            }
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
        });
    });
};

module.exports = { setupMeetingSocket };
