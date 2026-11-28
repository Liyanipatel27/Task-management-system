const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('Admin', 'Manager', 'Employee'), defaultValue: 'Employee' },
    status: { 
        type: DataTypes.ENUM('Online', 'Away', 'Meeting', 'Busy', 'DND', 'Offline', 'Presenting', 'In a Call', 'Be Right Back'), 
        defaultValue: 'Offline' 
    },
    lastManualStatus: { 
        type: DataTypes.ENUM('Online', 'Away', 'Meeting', 'Busy', 'DND', 'Offline', 'Presenting', 'In a Call', 'Be Right Back'), 
        defaultValue: 'Online' 
    },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    lastLogin: { type: DataTypes.DATE },
    lastLogoutAt: { type: DataTypes.DATE },
    lastSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    profilePhoto: { type: DataTypes.STRING, allowNull: true },
    mutedUserIds: { type: DataTypes.JSON, defaultValue: [] }
}, {
    tableName: 'users',
    timestamps: true
});

module.exports = User;
