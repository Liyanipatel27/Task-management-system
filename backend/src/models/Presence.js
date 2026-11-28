const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

/**
 * Presence Model
 * Tracks real-time user status, heartbeats, and activity states.
 */
const Presence = sequelize.define('Presence', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
    },
    status: {
        type: DataTypes.ENUM('Online', 'Away', 'Meeting', 'Busy', 'DND', 'Offline', 'Presenting', 'In a Call', 'Be Right Back'),
        defaultValue: 'Offline'
    },
    manualStatus: {
        type: DataTypes.ENUM('Online', 'Offline', 'Away', 'Meeting', 'Busy', 'DND', 'Presenting', 'In a Call', 'Be Right Back'),
        defaultValue: 'Online'
    },
    lastActive: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    isAway: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    isInMeeting: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    isScheduledMeeting: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    isPresenting: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    isInCall: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: 'presence',
    timestamps: true
});

module.exports = Presence;
