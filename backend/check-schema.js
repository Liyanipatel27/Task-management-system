const { File } = require('./src/models');
const sequelize = require('./src/config/db');

async function checkSchema() {
  try {
    const tableInfo = await sequelize.getQueryInterface().describeTable('Files');
    console.log('Files Table Columns:', Object.keys(tableInfo));
    
    try {
      const chatTableInfo = await sequelize.getQueryInterface().describeTable('ChatMessages');
      console.log('ChatMessages Table Columns:', Object.keys(chatTableInfo));
    } catch (e) {
      console.log('ChatMessages table does not exist!');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error describing table:', err);
    process.exit(1);
  }
}

checkSchema();
