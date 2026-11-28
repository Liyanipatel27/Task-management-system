const { Notification } = require('../models');

/**
 * Creates a notification and emits it via socket if the user is online
 * @param {Object} io - Socket.io instance
 * @param {Object} params - Notification parameters
 */
const createNotification = async (io, { userId, type, title, message, targetId = null }) => {
    try {
        // Double-check prevention: Don't create same unread notification within 5 seconds
        const fiveSecondsAgo = new Date(Date.now() - 5000);
        const duplicate = await Notification.findOne({
            where: {
                userId,
                type,
                title,
                message,
                isRead: false,
                createdAt: {
                    [require('sequelize').Op.gte]: fiveSecondsAgo
                }
            }
        });

        if (duplicate) return duplicate;

        const notif = await Notification.create({
            userId,
            type,
            title,
            message,
            targetId,
            status: 'Unread',
            isRead: false
        });

        // Emit to the specific user room
        if (io) {
            io.to(`user_${userId}`).emit('notification', notif);
        }

        return notif;
    } catch (err) {
        console.error('Error in createNotification service:', err);
        throw err;
    }
};

module.exports = { createNotification };
