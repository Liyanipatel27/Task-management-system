import { useEffect, useCallback, useState } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

let globalSocket = null;

/**
 * usePresence Hook
 * Manages real-time availability tracking via heartbeats,
 * activity, and tab visibility monitoring.
 */
const usePresence = (userId) => {
    const [socket, setSocket] = useState(globalSocket);

    const initSocket = useCallback(() => {
        if (!userId) return;

        if (!globalSocket) {
            globalSocket = io(SOCKET_URL, {
                withCredentials: true,
                transports: ['websocket', 'polling'],
                forceNew: true
            });

            globalSocket.on('connect', () => {
                console.log('Presence socket connected');
                globalSocket.emit('join', userId);
            });

            globalSocket.on('connect_error', (err) => {
                console.error('Presence socket error:', err);
            });

            setSocket(globalSocket);
        } else if (!socket) {
            setSocket(globalSocket);
            if (globalSocket.connected) {
                globalSocket.emit('join', userId);
            }
        }
    }, [userId, socket]);

    /**
     * Heartbeat System (Every 3 seconds)
     */
    useEffect(() => {
        if (!userId) return;
        initSocket();

        const interval = setInterval(() => {
            if (globalSocket?.connected) {
                if (document.hidden) {
                    globalSocket.emit('away');
                    console.log('Away ping sent');
                } else {
                    globalSocket.emit('heartbeat');
                    console.log('Heartbeat sent');
                }
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [userId, initSocket]);

    /**
     * Tab Visibility Detection
     * hidden -> away
     * visible -> heartbeat (online)
     */
    useEffect(() => {
        if (!userId) return;

        const handleVisibility = () => {
            if (globalSocket?.connected) {
                if (document.hidden) {
                    globalSocket.emit('away');
                    console.log('Away sent (Tab hidden)');
                } else {
                    globalSocket.emit('heartbeat');
                    console.log('Heartbeat sent (Tab visible)');
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [userId]);

    /**
     * Activity Tracking (Idle Detection)
     * - Teams logic: 5 mins inactivity -> Away
     * - Any interaction -> Online
     */
    useEffect(() => {
        if (!userId) return;

        let idleTimer;
        let isAwayLocal = false;

        const resetIdleTimer = () => {
            if (idleTimer) clearTimeout(idleTimer);
            
            // If we were away, tell the server we are back
            if (isAwayLocal) {
                if (globalSocket?.connected) {
                    globalSocket.emit('activity');
                    console.log('Activity detected: returning to Online');
                }
                isAwayLocal = false;
            }

            // Set Away status after 5 minutes of total inactivity
            idleTimer = setTimeout(() => {
                if (globalSocket?.connected && !document.hidden) {
                    globalSocket.emit('away');
                    console.log('Idle timeout: marking Away');
                    isAwayLocal = true;
                }
            }, 300000); // 5 minutes
        };

        const handleInteraction = () => {
             resetIdleTimer();
        };

        // Initialize timer
        resetIdleTimer();

        window.addEventListener('mousemove', handleInteraction);
        window.addEventListener('keydown', handleInteraction);
        window.addEventListener('mousedown', handleInteraction);
        window.addEventListener('scroll', handleInteraction);

        return () => {
            window.removeEventListener('mousemove', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
            window.removeEventListener('mousedown', handleInteraction);
            window.removeEventListener('scroll', handleInteraction);
            if (idleTimer) clearTimeout(idleTimer);
        };
    }, [userId]);

    /**
     * Explicit Disconnect on Exit (Speeds up Offline detection)
     */
    useEffect(() => {
        if (!userId) return;
        const handleUnload = () => {
            if (globalSocket?.connected) {
                globalSocket.disconnect();
            }
        };
        window.addEventListener('beforeunload', handleUnload);
        return () => window.removeEventListener('beforeunload', handleUnload);
    }, [userId]);

    return socket;
};

export default usePresence;
