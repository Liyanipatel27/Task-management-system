const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TrainingModule = sequelize.define('TrainingModule', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT },
    sequenceOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdBy: { type: DataTypes.INTEGER }
}, {
    tableName: 'training_modules',
    timestamps: true
});

module.exports = TrainingModule;
