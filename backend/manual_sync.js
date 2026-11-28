const sequelize = require('./src/config/db');
const { ChatMessage, User, File, Project, Task } = require('./src/models');

async function syncDB() {
    try {
        await sequelize.authenticate();
        console.log('Database connected.');
        
        console.log('Syncing models with { alter: true }...');
        await sequelize.sync({ alter: true });
        
        console.log('Database synced successfully!');
        
        // Final verification check for columns
        const desc = await sequelize.getQueryInterface().describeTable('ChatMessages');
        console.log('ChatMessages columns:', Object.keys(desc));
        
        process.exit(0);
    } catch (err) {
        console.error('Sync failed:', err);
        process.exit(1);
    }
}

syncDB();
