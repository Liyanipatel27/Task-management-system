const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TimeLog = sequelize.define('TimeLog', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    taskId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    startTime: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    endTime: { type: DataTypes.DATE, allowNull: true },
    duration: { type: DataTypes.INTEGER, defaultValue: 0 }, // in seconds
    status: { type: DataTypes.ENUM('active', 'stopped'), defaultValue: 'active' },
    note: { type: DataTypes.TEXT, allowNull: true }
}, {
    tableName: 'time_logs',
    timestamps: true
});

module.exports = TimeLog;
