const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TaskFollowup = sequelize.define('TaskFollowup', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    taskId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'tasks', key: 'id' }
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' }
    }
}, {
    tableName: 'task_followups',
    timestamps: true
});

module.exports = TaskFollowup;
