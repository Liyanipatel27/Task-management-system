const sequelize = require('./src/config/db');

async function checkSchema() {
  try {
    const tableInfo = await sequelize.getQueryInterface().describeTable('files');
    console.log('--- Files Table ---');
    Object.keys(tableInfo).forEach(col => {
      console.log(`Column: ${col}`);
    });
    
    try {
      const chatTableInfo = await sequelize.getQueryInterface().describeTable('ChatMessages');
      console.log('\n--- ChatMessages Table ---');
      Object.keys(chatTableInfo).forEach(col => {
        console.log(`Column: ${col}`);
      });
    } catch (e) {
      console.log('\nChatMessages table does not exist!');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error describing table:', err);
    process.exit(1);
  }
}

checkSchema();
