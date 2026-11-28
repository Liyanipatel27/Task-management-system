const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Project = sequelize.define('Project', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Project name is required' }
        }
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    startDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    dueDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('Not Started', 'Pending', 'In Progress', 'Active', 'On Hold', 'Completed'),
        defaultValue: 'Not Started'
    },
    managerId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    modules: {
        type: DataTypes.TEXT, // Store as JSON string or comma-separated
        allowNull: true
    }
}, {
    tableName: 'projects',
    timestamps: true
});


module.exports = Project;
