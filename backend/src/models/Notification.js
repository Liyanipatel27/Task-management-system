const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Notification = sequelize.define('Notification', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: true }, // NULL if global broadcast
    title: { type: DataTypes.STRING, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    type: { type: DataTypes.ENUM('INFO', 'WARNING', 'URGENT', 'SUCCESS', 'CHAT', 'TASK_ASSIGNED', 'TASK_COMPLETED', 'MEETING_INVITATION'), defaultValue: 'INFO' },
    isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
    expiresAt: { type: DataTypes.DATE, allowNull: true }
}, {
    tableName: 'notifications',
    timestamps: true
});

module.exports = Notification;
