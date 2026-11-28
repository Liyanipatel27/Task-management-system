const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TrainingProgress = sequelize.define('TrainingProgress', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    moduleId: { type: DataTypes.INTEGER, allowNull: false },
    status: { type: DataTypes.ENUM('LOCKED', 'UNLOCKED', 'COMPLETED'), defaultValue: 'LOCKED' },
    highestScore: { type: DataTypes.FLOAT, defaultValue: 0.0 }
}, {
    tableName: 'training_progress',
    timestamps: true
});

module.exports = TrainingProgress;
