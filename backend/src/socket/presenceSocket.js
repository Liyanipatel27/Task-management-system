const { Presence, User } = require('../models');
const { PresenceController, resolveStatus } = require('../controllers/presenceController');

// Track active sockets and user state cache for rapid lookup
const userSockets = new Map(); // userId -> Set of socketIds
const userStateCache = new Map(); // userId -> Presence object (cached)

const HEARTBEAT_TIMEOUT = 10000; // 10 seconds before marking offline
const CLEANUP_INTERVAL = 5000;   // 5 seconds check frequency

const setupPresenceSocket = (io) => {
    io.on('connection', (socket) => {
        /**
         * Join: Identify user and initialize state
         */
        socket.on('join', async (userId) => {
            if (!userId) return;
            const uid = userId.toString();
            socket.userId = uid;
            socket.join(`user_${uid}`);

            if (!userSockets.has(uid)) userSockets.set(uid, new Set());
            userSockets.get(uid).add(socket.id);

            try {
                // Fetch/Create presence and sync calendar immediately
                const presence = await PresenceController.getOrCreatePresence(uid);
                await PresenceController.syncUserCalendar(uid);
                
                presence.lastActive = new Date();
                presence.isAway = false;
                presence.status = resolveStatus(presence);
                await presence.save();
                
                // Sync to User table for persistent visibility in lists
                await User.update(
                    { status: presence.status, lastSeen: new Date() }, 
                    { where: { id: uid } }
                );
                
                userStateCache.set(uid, presence);

                // Broadcast update
                io.emit('status-updated', { userId: uid, status: presence.status });
                io.emit('presence:update', await getAllPresenceData());
            } catch (err) {
                console.error('Socket Join Error:', err);
            }
        });

        /**
         * Heartbeat: Called every 3s by client
         */
        socket.on('heartbeat', async () => {
            if (!socket.userId) return;
            const uid = socket.userId;
            console.log('heartbeat received', uid);
            const presence = userStateCache.get(uid);
            
            if (presence) {
                presence.lastActive = new Date();
                // 💡 Heartbeat alone no longer clears "Away" status.
                // This allows 5-minute idle to persist until true activity is detected.
                
                const newStatus = resolveStatus(presence);
                if (presence.status !== newStatus) {
                    presence.status = newStatus;
                    await presence.save();
                    
                    // Sync to User table
                    await User.update(
                        { status: newStatus, lastSeen: new Date() }, 
                        { where: { id: uid } }
                    );

                    io.emit('status-updated', { userId: uid, status: presence.status });
                    io.emit('presence:update', await getAllPresenceData());
                } else {
                    // Just update lastSeen even if status didn't change
                    await User.update({ lastSeen: new Date() }, { where: { id: uid } });
                }
            }
        });

        /**
         * Away: Triggered when tab is hidden OR idle timeout
         */
        socket.on('away', async () => {
            if (!socket.userId) return;
            const uid = socket.userId;
            console.log('away received', uid);
            const presence = userStateCache.get(uid);
            
            if (presence && !presence.isAway) {
                presence.isAway = true;
                presence.status = resolveStatus(presence);
                await presence.save();
                
                // Sync to User table
                await User.update(
                    { status: presence.status, lastSeen: new Date() }, 
                    { where: { id: uid } }
                );

                io.emit('status-updated', { userId: uid, status: presence.status });
                io.emit('presence:update', await getAllPresenceData());
            }
        });

        /**
         * Activity: Explicitly clearing "Away" on user interaction
         */
        socket.on('activity', async () => {
            if (!socket.userId) return;
            const uid = socket.userId;
            console.log('activity received', uid);
            const presence = userStateCache.get(uid);
            
            if (presence && presence.isAway) {
                presence.isAway = false;
                presence.status = resolveStatus(presence);
                await presence.save();
                
                // Sync to User table
                await User.update(
                    { status: presence.status, lastSeen: new Date() }, 
                    { where: { id: uid } }
                );

                io.emit('status-updated', { userId: uid, status: presence.status });
                io.emit('presence:update', await getAllPresenceData());
            }
        });

        /**
         * Real-time Presence State: Toggle isInMeeting, isPresenting, etc.
         */
        socket.on('updatePresence', async (data) => {
            if (!socket.userId) return;
            const uid = socket.userId;
            
            try {
                const presence = await PresenceController.updateUserState(uid, data);
                // Also ensure activity clears away if we are emitting a new state
                if (presence.isAway) {
                    presence.isAway = false;
                    await presence.save();
                }
                userStateCache.set(uid, presence);
                
                io.emit('status-updated', { userId: uid, status: presence.status });
                io.emit('presence:update', await getAllPresenceData());
            } catch (err) {
                console.error('Update Presence Error:', err);
            }
        });

        /**
         * Manual Status: User explicitly sets busy, dnd, etc.
         */
        socket.on('manualStatus', async (data) => {
            if (!socket.userId) return;
            const uid = socket.userId;
            
            try {
                const presence = await PresenceController.updateUserState(uid, {
                    manualStatus: data.status
                });
                
                userStateCache.set(uid, presence);
                io.emit('status-updated', { userId: uid, status: presence.status });
                io.emit('presence:update', await getAllPresenceData());
            } catch (err) {
                console.error('Manual Status Error:', err);
            }
        });

        socket.on('disconnect', () => {
            if (socket.userId) {
                const uid = socket.userId;
                const sockets = userSockets.get(uid);
                if (sockets) {
                    sockets.delete(socket.id);
                }
            }
        });
    });

    /**
     * Background Cleanup: Mark users as Offline if heartbeat stops
     */
    setInterval(async () => {
        const now = Date.now();
        for (const [uid, presence] of userStateCache.entries()) {
            if (now - new Date(presence.lastActive).getTime() > HEARTBEAT_TIMEOUT) {
                const sockets = userSockets.get(uid);
                if (!sockets || sockets.size === 0) {
                    try {
                        presence.status = 'Offline';
                        await presence.save();
                        
                        // Sync to User table
                        await User.update({ status: 'Offline' }, { where: { id: uid } });

                        userStateCache.delete(uid);
                        userSockets.delete(uid);
                        
                        io.emit('status-updated', { userId: uid, status: 'Offline' });
                        io.emit('presence:update', await getAllPresenceData());
                    } catch (err) {
                        console.error('Cleanup Error:', err);
                    }
                }
            }
        }
    }, CLEANUP_INTERVAL);

    /**
     * Periodic Calendar Sync: (1 minute)
     */
    setInterval(async () => {
        for (const [uid, presence] of userStateCache.entries()) {
            try {
                const { changed } = await PresenceController.syncUserCalendar(uid);
                if (changed) {
                    io.emit('status-updated', { userId: uid, status: presence.status });
                    io.emit('presence:update', await getAllPresenceData());
                }
            } catch (err) {
                console.error(`Calendar Sync Error for ${uid}:`, err);
            }
        }
    }, 60000);
};

async function getAllPresenceData() {
    try {
        return await Presence.findAll({
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'profilePhoto'] }]
        });
    } catch (err) {
        console.error('Fetch All Presence Error:', err);
        return [];
    }
}

module.exports = { setupPresenceSocket };
