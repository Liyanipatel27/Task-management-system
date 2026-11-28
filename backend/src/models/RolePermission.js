const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const RolePermission = sequelize.define('RolePermission', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    roleId: {
        type: DataTypes.INTEGER,
        field: 'role_id'
    },
    permissionId: {
        type: DataTypes.INTEGER,
        field: 'permission_id'
    }
}, {
    tableName: 'role_permissions',
    timestamps: false
});

module.exports = RolePermission;
