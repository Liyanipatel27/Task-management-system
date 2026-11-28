const { ChatMessage, User, Notification } = require('../models');

const setupChatSocket = (io) => {
    io.on('connection', (socket) => {
        socket.on('join_chat', (userId) => {
            socket.userId = userId;
            socket.join(`user_${userId}`);
            console.log(`User ${userId} joined their private chat room.`);
        });

        socket.on('send_private_message', async (data) => {
            const { senderId, receiverId, content, fileUrl, fileName, fileType } = data;
            
            try {
                const newMessage = await ChatMessage.create({
                    senderId,
                    receiverId,
                    content,
                    fileUrl,
                    fileName,
                    fileType
                });

                const sender = await User.findByPk(senderId, { attributes: ['id', 'name', 'profilePhoto'] });
                const messageToSend = {
                    ...newMessage.toJSON(),
                    sender
                };

                io.to(`user_${receiverId}`).emit('receive_private_message', messageToSend);
                io.to(`user_${senderId}`).emit('receive_private_message', messageToSend);

                // Real-time toast only, no DB record for CHAT
                io.to(`user_${receiverId}`).emit('chat_notification', {
                    id: newMessage.id,
                    title: `Message from ${sender.name}`,
                    message: content || (fileUrl ? 'Shared a file' : 'Sent you a message'),
                    senderId: senderId,
                    type: 'CHAT'
                });
                
            } catch (err) {
                console.error('Error sending private message:', err);
                socket.emit('chat_error', { error: 'Failed to send message' });
            }
        });

        socket.on('edit_message', (data) => {
            const { messageId, receiverId, content } = data;
            io.to(`user_${receiverId}`).emit('message_edited', { messageId, content });
            io.to(`user_${socket.userId}`).emit('message_edited', { messageId, content });
        });

        socket.on('delete_message', (data) => {
            const { messageId, receiverId, mode } = data; // mode: 'me' or 'everyone'
            
            if (mode === 'everyone') {
                io.to(`user_${receiverId}`).emit('message_deleted', { messageId });
                io.to(`user_${socket.userId}`).emit('message_deleted', { messageId });
            } else {
                // Delete for me only (emit to own room so all tabs of current user sync)
                io.to(`user_${socket.userId}`).emit('message_deleted_local', { messageId });
            }
        });

        socket.on('react_message', (data) => {
            const { messageId, receiverId, reactions } = data;
            io.to(`user_${receiverId}`).emit('message_reacted', { messageId, reactions });
            io.to(`user_${socket.userId}`).emit('message_reacted', { messageId, reactions });
        });

        socket.on('typing', (data) => {
            const { receiverId } = data;
            io.to(`user_${receiverId}`).emit('user_typing', { userId: socket.userId });
        });

        socket.on('mark_seen', async ({ senderId, receiverId }) => {
            try {
                await ChatMessage.update(
                    { read: true },
                    {
                        where: {
                            senderId,
                            receiverId,
                            read: false
                        }
                    }
                );
                // Notify the sender that their messages were seen (for blue ticks if needed)
                io.to(`user_${senderId}`).emit('messages_seen', { seenBy: receiverId });
                // Also can emit back to receiver to sync other tabs/Navbar
                io.to(`user_${receiverId}`).emit('update_unread', { from: senderId, count: 0 });

                // ALSO: Mark CHAT notifications as read for this user from this sender
                // Since we don't have senderId in Notification model directly, we can 
                // match by type: 'CHAT' and optionally title/message if we had more info.
                // For now, let's mark ALL CHAT notifications for this user as read to keep it simple and clean.
                await Notification.update(
                    { isRead: true },
                    { 
                        where: { 
                            userId: receiverId, 
                            type: 'CHAT',
                            isRead: false
                        }
                    }
                );
                // Trigger a notification refresh on the frontend if needed
                io.to(`user_${receiverId}`).emit('notification_read_sync');

            } catch (err) {
                console.error('Error marking messages as seen:', err);
            }
        });

        socket.on('disconnect', () => {
            console.log(`Socket ${socket.id} disconnected from chat.`);
        });
    });
};

module.exports = { setupChatSocket };
