const sequelize = require('../src/config/db');
const { DataTypes } = require('sequelize');

async function fixChatSchema() {
  try {
    const queryInterface = sequelize.getQueryInterface();
    
    // Check Users table
    const userTableInfo = await queryInterface.describeTable('users');
    if (!userTableInfo.mutedUserIds) {
      console.log('Adding mutedUserIds to users table...');
      await queryInterface.addColumn('users', 'mutedUserIds', {
        type: DataTypes.JSON,
        defaultValue: []
      });
    } else {
      console.log('mutedUserIds already exists on users.');
    }

    // Check ChatMessage table (likely ChatMessages)
    // Let's check which table name it uses
    const tables = await queryInterface.showAllTables();
    console.log('Tables in DB:', tables);
    
    const chatTable = tables.find(t => t.toLowerCase() === 'chatmessages' || t.toLowerCase() === 'chatmessage');
    if (!chatTable) {
      console.log('Chat table not found. Models might not have synced at all yet.');
    } else {
      const chatTableInfo = await queryInterface.describeTable(chatTable);
      
      if (!chatTableInfo.deletedBySender) {
        console.log(`Adding deletedBySender to ${chatTable} table...`);
        await queryInterface.addColumn(chatTable, 'deletedBySender', {
          type: DataTypes.BOOLEAN,
          defaultValue: false
        });
      }
      
      if (!chatTableInfo.deletedByReceiver) {
        console.log(`Adding deletedByReceiver to ${chatTable} table...`);
        await queryInterface.addColumn(chatTable, 'deletedByReceiver', {
          type: DataTypes.BOOLEAN,
          defaultValue: false
        });
      }
    }

    console.log('Schema update complete.');
    process.exit(0);
  } catch (err) {
    console.error('Error updating schema:', err);
    process.exit(1);
  }
}

fixChatSchema();
