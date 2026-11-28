const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const MaterialProgress = sequelize.define('MaterialProgress', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    materialId: { type: DataTypes.INTEGER, allowNull: false },
    isCompleted: { type: DataTypes.BOOLEAN, defaultValue: false },
    watchTimeSeconds: { type: DataTypes.INTEGER, defaultValue: 0 }
}, {
    tableName: 'material_progress',
    timestamps: true
});

module.exports = MaterialProgress;
