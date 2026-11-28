const { DataTypes } = require('sequelize');
const sequelize = require('./src/config/db');

async function migrate() {
    try {
        console.log('Adding dependencyId to tasks table...');
        await sequelize.getQueryInterface().addColumn('tasks', 'dependencyId', {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'tasks',
                key: 'id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });
        console.log('Success!');
    } catch (err) {
        console.error('Migration failed:', err.message);
    } finally {
        await sequelize.close();
    }
}

migrate();
