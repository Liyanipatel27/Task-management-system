const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const ActivityLog = sequelize.define('ActivityLog', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    action: { type: DataTypes.STRING, allowNull: false },
    targetType: { type: DataTypes.STRING },
    targetId: { type: DataTypes.INTEGER },
    details: { type: DataTypes.TEXT },
    ipAddress: { type: DataTypes.STRING }
}, {
    tableName: 'activity_logs',
    timestamps: true
});

module.exports = ActivityLog;
