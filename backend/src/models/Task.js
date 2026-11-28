const { DataTypes } = require('sequelize');
  const sequelize = require('../config/db');
 
  const Task = sequelize.define('Task', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      title: { type: DataTypes.STRING, allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      status: { type: DataTypes.ENUM('Not Started', 'Pending', 'Approved', 'In Progress', 'Completed', 'Canceled', 'On Hold'), defaultValue: 'Not Started' },
      priority: { type: DataTypes.ENUM('Low', 'Medium', 'High'), defaultValue: 'Medium' },
      dueDate: { type: DataTypes.DATEONLY, allowNull: true },
      startDate: { type: DataTypes.DATEONLY, allowNull: true },
      projectId: { type: DataTypes.INTEGER, allowNull: true },
      parentId: { type: DataTypes.INTEGER, allowNull: true },
      dependencyId: { type: DataTypes.INTEGER, allowNull: true },
      userId: { type: DataTypes.INTEGER, allowNull: true }, // Creator
      checklist: { type: DataTypes.JSON, defaultValue: [] },
      type: { type: DataTypes.ENUM('General', 'Daily'), defaultValue: 'General' }
  }, {
      tableName: 'tasks',
      timestamps: true
  });

module.exports = Task;
