const { ChatMessage, User } = require('../models');
const { Op } = require('sequelize');

const getChatHistory = async (req, res) => {
    try {
        const { otherUserId } = req.params;
        const myId = req.user.id || req.user.userId;

        const { limit = 20, offset = 0 } = req.query;
        const messages = await ChatMessage.findAll({
            where: {
                [Op.or]: [
                    { senderId: myId, receiverId: otherUserId, deletedBySender: false },
                    { senderId: otherUserId, receiverId: myId, deletedByReceiver: false }
                ]
            },
            include: [
                { model: User, as: 'sender', attributes: ['id', 'name', 'profilePhoto'] },
                { model: User, as: 'receiver', attributes: ['id', 'name', 'profilePhoto'] }
            ],
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Reverse to show ASC order for the UI
        res.json(messages.reverse());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const getChatUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id || req.user.userId;
    const users = await User.findAll({
      where: {
        id: { [Op.ne]: currentUserId }
      },
      attributes: ['id', 'name', 'email', 'role', 'status', 'profilePhoto']
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getRecentChats = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;
        console.log(`Fetching recent chats for user: ${userId}`);

        const messages = await ChatMessage.findAll({
            where: {
                [Op.or]: [
                    { senderId: userId, deletedBySender: false },
                    { receiverId: userId, deletedByReceiver: false }
                ]
            },
            order: [['createdAt', 'DESC']],
            include: [
                { model: User, as: 'sender', attributes: ['id', 'name', 'email', 'role', 'status', 'profilePhoto'] },
                { model: User, as: 'receiver', attributes: ['id', 'name', 'email', 'role', 'status', 'profilePhoto'] }
            ]
        });

        const recents = [];
        const seenIds = new Set();
        const unreadCounts = {};

        // Calculate unread counts
        const unreadMessages = await ChatMessage.findAll({
            where: {
                receiverId: userId,
                read: false
            },
            attributes: ['senderId']
        });

        unreadMessages.forEach(m => {
            unreadCounts[m.senderId] = (unreadCounts[m.senderId] || 0) + 1;
        });

        messages.forEach(msg => {
            const otherUser = msg.senderId === userId ? msg.receiver : msg.sender;
            if (!otherUser) return;
            if (!seenIds.has(otherUser.id)) {
                seenIds.add(otherUser.id);
                recents.push({
                    user: otherUser,
                    lastMessage: msg.isDeleted ? 'This message was deleted' : (msg.content || (msg.fileUrl ? '📎 File attachment' : '')),
                    lastMessageTime: msg.createdAt,
                    senderId: msg.senderId,
                    isDeleted: msg.isDeleted,
                    unreadCount: unreadCounts[otherUser.id] || 0
                });
            }
        });

        res.json(recents);
    } catch (err) {
        console.error('Error in getRecentChats:', err);
        res.status(500).json({ 
            error: 'Failed to fetch recent chats',
            details: err.message,
            stack: err.stack
        });
    }
};

const editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;
        const userId = req.user.id || req.user.userId;

        const message = await ChatMessage.findOne({ where: { id: messageId, senderId: userId } });
        if (!message) return res.status(404).json({ error: 'Message not found or unauthorized' });

        message.content = content;
        message.isEdited = true;
        await message.save();

        res.json(message);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { mode } = req.body; // 'me' or 'everyone'
        const userId = req.user.id || req.user.userId;

        const message = await ChatMessage.findByPk(messageId);
        if (!message) return res.status(404).json({ error: 'Message not found' });

        if (mode === 'everyone') {
            // Only sender can delete for everyone
            if (message.senderId !== userId) {
                return res.status(403).json({ error: 'Only the sender can delete this message for everyone' });
            }
            message.isDeleted = true;
            message.content = null;
            message.fileUrl = null;
            message.fileName = null;
        } else {
            // Delete for me
            if (message.senderId === userId) {
                message.deletedBySender = true;
            } else if (message.receiverId === userId) {
                message.deletedByReceiver = true;
            } else {
                return res.status(403).json({ error: 'Unauthorized to delete this message' });
            }
        }

        await message.save();
        res.json(message);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const reactToMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { emoji } = req.body;
        const userId = req.user.id || req.user.userId;

        const message = await ChatMessage.findByPk(messageId);
        if (!message) return res.status(404).json({ error: 'Message not found' });

        const reactions = message.reactions || {};
        if (reactions[emoji] && reactions[emoji].includes(userId)) {
            reactions[emoji] = reactions[emoji].filter(id => id !== userId);
            if (reactions[emoji].length === 0) delete reactions[emoji];
        } else {
            if (!reactions[emoji]) reactions[emoji] = [];
            reactions[emoji].push(userId);
        }

        message.reactions = reactions;
        message.changed('reactions', true);
        await message.save();

        res.json(message);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const markMessagesAsRead = async (req, res) => {
    try {
        const { senderId } = req.params;
        const myId = req.user.id || req.user.userId;

        await ChatMessage.update({ read: true }, {
            where: {
                senderId,
                receiverId: myId,
                read: false
            }
        });

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const deleteChatHistory = async (req, res) => {
    try {
        const { otherUserId } = req.params;
        const myId = req.user.id || req.user.userId;

        // Mark messages where I am the sender as deletedBySender
        await ChatMessage.update(
            { deletedBySender: true },
            { where: { senderId: myId, receiverId: otherUserId } }
        );

        // Mark messages where I am the receiver as deletedByReceiver
        await ChatMessage.update(
            { deletedByReceiver: true },
            { where: { receiverId: myId, senderId: otherUserId } }
        );

        res.json({ success: true, message: 'Chat history deleted for you' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const toggleMuteUser = async (req, res) => {
    try {
        const { otherUserId } = req.params;
        const myId = req.user.id || req.user.userId;

        const user = await User.findByPk(myId);
        let mutedIds = user.mutedUserIds || [];
        
        // Ensure it's an array
        if (!Array.isArray(mutedIds)) mutedIds = [];

        const index = mutedIds.indexOf(parseInt(otherUserId));
        if (index > -1) {
            mutedIds.splice(index, 1);
        } else {
            mutedIds.push(parseInt(otherUserId));
        }

        user.mutedUserIds = mutedIds;
        user.changed('mutedUserIds', true);
        await user.save();

        res.json({ success: true, mutedUserIds: mutedIds });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const uploadChatFile = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        res.json({
            fileName: req.file.originalname,
            fileUrl: `/uploads/tasks/${req.file.filename}`,
            fileType: req.file.mimetype
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const bulkDeleteMessages = async (req, res) => {
    try {
        const { messageIds, mode } = req.body;
        const userId = req.user.id || req.user.userId;

        if (!Array.isArray(messageIds) || messageIds.length === 0) {
            return res.status(400).json({ error: 'No message IDs provided' });
        }

        const messages = await ChatMessage.findAll({ where: { id: messageIds } });
        const io = req.app.get('socketio');

        for (const message of messages) {
            if (mode === 'everyone') {
                if (message.senderId === userId) {
                    message.isDeleted = true;
                    message.content = null;
                    message.fileUrl = null;
                    message.fileName = null;
                    await message.save();
                    
                    if (io) {
                        io.to(`user_${message.receiverId}`).emit('message_deleted', { messageId: message.id });
                        io.to(`user_${message.senderId}`).emit('message_deleted', { messageId: message.id });
                    }
                }
            } else {
                if (message.senderId === userId) {
                    message.deletedBySender = true;
                    await message.save();
                    if (io) io.to(`user_${userId}`).emit('message_deleted_local', { messageId: message.id });
                } else if (message.receiverId === userId) {
                    message.deletedByReceiver = true;
                    await message.save();
                    if (io) io.to(`user_${userId}`).emit('message_deleted_local', { messageId: message.id });
                }
            }
        }

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getChatHistory,
    getChatUsers,
    getRecentChats,
    editMessage,
    deleteMessage,
    reactToMessage,
    uploadChatFile,
    markMessagesAsRead,
    deleteChatHistory,
    toggleMuteUser,
    bulkDeleteMessages
};
