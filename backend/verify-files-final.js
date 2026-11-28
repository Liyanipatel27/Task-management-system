const sequelize = require('./src/config/db');

async function verifyAllColumns() {
  try {
    const queryInterface = sequelize.getQueryInterface();
    const tableInfo = await queryInterface.describeTable('files');
    const cols = Object.keys(tableInfo);
    
    console.log('Current columns in "files" table:', cols);
    
    const requiredCols = ['id', 'name', 'url', 'type', 'size', 'taskId', 'projectId', 'uploadedBy', 'createdAt', 'updatedAt'];
    const missing = requiredCols.filter(c => !cols.includes(c));
    
    if (missing.length > 0) {
      console.log('MISSING COLUMNS:', missing);
      for (const col of missing) {
          console.log(`Adding missing column: ${col}`);
          let type = require('sequelize').DataTypes.STRING;
          if (col === 'size' || col === 'taskId' || col === 'projectId' || col === 'uploadedBy') {
              type = require('sequelize').DataTypes.INTEGER;
          }
          await queryInterface.addColumn('files', col, { type, allowNull: true });
      }
      console.log('Missing columns added.');
    } else {
      console.log('All required columns exist.');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error verifying columns:', err);
    process.exit(1);
  }
}

verifyAllColumns();
