const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const MeetingParticipant = sequelize.define('MeetingParticipant', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    meetingId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'meetings',
            key: 'id'
        }
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    status: {
        type: DataTypes.ENUM('Pending', 'Accepted', 'Rejected'),
        defaultValue: 'Pending'
    }
}, {
    tableName: 'meeting_participants',
    timestamps: true
});

module.exports = MeetingParticipant;
