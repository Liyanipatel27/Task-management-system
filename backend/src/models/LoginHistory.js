const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const LoginHistory = sequelize.define('LoginHistory', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    email: { type: DataTypes.STRING, allowNull: false },
    ipAddress: { type: DataTypes.STRING },
    userAgent: { type: DataTypes.TEXT },
    status: { type: DataTypes.ENUM('SUCCESS', 'FAILURE'), defaultValue: 'SUCCESS' },
    message: { type: DataTypes.STRING }
}, {
    tableName: 'login_history',
    timestamps: true
});

module.exports = LoginHistory;
