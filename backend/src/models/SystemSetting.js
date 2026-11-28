const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const SystemSetting = sequelize.define('SystemSetting', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    key: { type: DataTypes.STRING, allowNull: false, unique: true },
    value: { type: DataTypes.TEXT },
    type: { type: DataTypes.ENUM('STRING', 'NUMBER', 'BOOLEAN', 'JSON'), defaultValue: 'STRING' },
    description: { type: DataTypes.STRING }
}, {
    tableName: 'system_settings',
    timestamps: true
});

module.exports = SystemSetting;
