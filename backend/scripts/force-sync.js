const sequelize = require('../src/config/db');
const { User, ChatMessage } = require('../src/models');

async function forceSync() {
    try {
        await sequelize.authenticate();
        console.log('Database connected.');
        
        console.log('Syncing User model...');
        await User.sync({ alter: true });
        
        console.log('Syncing ChatMessage model...');
        await ChatMessage.sync({ alter: true });
        
        console.log('Syncing all other models...');
        await sequelize.sync({ alter: true });
        
        console.log('Schema sync complete!');
        process.exit(0);
    } catch (err) {
        console.error('Sync failed:', err);
        process.exit(1);
    }
}

forceSync();
