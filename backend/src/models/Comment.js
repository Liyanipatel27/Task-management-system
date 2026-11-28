const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Comment = sequelize.define('Comment', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    text: { type: DataTypes.TEXT, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    taskId: { type: DataTypes.INTEGER, allowNull: false },
    attachments: { type: DataTypes.TEXT, allowNull: true } // Store file paths as JSON string
}, {
    tableName: 'comments',
    timestamps: true
});

module.exports = Comment;
