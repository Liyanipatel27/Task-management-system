const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TrainingMaterial = sequelize.define('TrainingMaterial', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    moduleId: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false },
    type: { type: DataTypes.ENUM('VIDEO', 'DOCUMENT'), allowNull: false },
    fileUrl: { type: DataTypes.STRING, allowNull: false },
    minReadTimeSeconds: { type: DataTypes.INTEGER, defaultValue: 0 },
    orderIndex: { type: DataTypes.INTEGER, defaultValue: 0 }
}, {
    tableName: 'training_materials',
    timestamps: true
});

module.exports = TrainingMaterial;
