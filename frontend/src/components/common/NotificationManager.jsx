import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const NotificationManager = () => {
    const navigate = useNavigate();

    useEffect(() => {
        // Request Permission on mount
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }

        const handleNewNotification = (event) => {
            const notif = event.detail;
            const isMuted = localStorage.getItem('notificationsMuted') === 'true';
            
            // 1. Show Desktop Notification if permission granted
            if (Notification.permission === 'granted' && !isMuted) {
                const isActiveChat = window.location.pathname === '/chat' && document.hasFocus();
                if (isActiveChat) {
                    return; // Suppress Desktop Notification if they are actively looking at the chat
                }

                const title = notif.title || 'New Notification';
                
                // Stack chat notifications per sender to prevent spamming the OS
                const stableTag = notif.type === 'CHAT' ? `chat-${notif.senderId}` : (notif.id || `notif-${title}-${notif.message.slice(0, 20)}`);
                
                const notification = new Notification(title, {
                    body: notif.message,
                    tag: stableTag
                });

                notification.onclick = () => {
                    // Pull the browser to the foreground if hidden in Windows
                    window.focus();
                    notification.close();
                    
                    if (notif.type === 'CHAT') {
                        navigate('/chat');
                    }
                };
            }
        };

        // Listen for the custom event dispatched by Navbar (or other components)
        window.addEventListener('new-notification', handleNewNotification);

        return () => {
            window.removeEventListener('new-notification', handleNewNotification);
        };
    }, []);

    return null; // This component doesn't render anything
};

export default NotificationManager;
