const sequelize = require('./src/config/db');

async function migrate() {
    try {
        await sequelize.authenticate();
        console.log('DB connected');
        
        const [results] = await sequelize.query("ALTER TABLE notifications MODIFY type ENUM('INFO', 'WARNING', 'URGENT', 'SUCCESS', 'CHAT') DEFAULT 'INFO'");
        console.log('Enum updated successfully');
        
        const desc = await sequelize.getQueryInterface().describeTable('notifications');
        console.log('Current Type Enum:', desc.type.type);
        
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err.message);
        process.exit(1);
    }
}

migrate();
