const sequelize = require('./src/config/db');
const { DataTypes } = require('sequelize');

async function fixSchema() {
    try {
        const queryInterface = sequelize.getQueryInterface();
        const tableInfo = await queryInterface.describeTable('meetings');
        
        if (!tableInfo.taskId) {
            console.log('Adding taskId to meetings...');
            await queryInterface.addColumn('meetings', 'taskId', {
                type: DataTypes.INTEGER,
                allowNull: true
            });
        }
        
        if (!tableInfo.projectId) {
            console.log('Adding projectId to meetings...');
            await queryInterface.addColumn('meetings', 'projectId', {
                type: DataTypes.INTEGER,
                allowNull: true
            });
        }
        
        console.log('Schema fix complete.');
        process.exit(0);
    } catch (err) {
        console.error('Migration Error:', err);
        process.exit(1);
    }
}

fixSchema();
