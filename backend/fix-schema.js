const sequelize = require('./src/config/db');

async function fixSchema() {
  try {
    const queryInterface = sequelize.getQueryInterface();
    const tableInfo = await queryInterface.describeTable('files');
    
    if (!tableInfo.projectId) {
      console.log('Adding projectId column...');
      await queryInterface.addColumn('files', 'projectId', {
        type: require('sequelize').DataTypes.INTEGER,
        allowNull: true
      });
    } else {
      console.log('projectId already exists.');
    }

    if (!tableInfo.uploadedBy) {
        console.log('Adding uploadedBy column...');
        await queryInterface.addColumn('files', 'uploadedBy', {
            type: require('sequelize').DataTypes.INTEGER,
            allowNull: true // Temporarily allow null for existing records
        });
    } else {
        console.log('uploadedBy already exists.');
    }

    console.log('Schema update complete.');
    process.exit(0);
  } catch (err) {
    console.error('Error updating schema:', err);
    process.exit(1);
  }
}

fixSchema();
