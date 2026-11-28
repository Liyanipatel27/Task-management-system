const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TaskAssignee = sequelize.define('TaskAssignee', {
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
    tableName: 'task_assignees',
    timestamps: true
});

module.exports = TaskAssignee;
