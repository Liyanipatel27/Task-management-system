const sequelize = require('./src/config/db');

async function clean() {
    try {
        await sequelize.authenticate();
        console.log('Connected');
        const [rows] = await sequelize.query('SHOW INDEX FROM users');
        const keys = rows.map(r => r.Key_name).filter(k => k.includes('email') || k.includes('users_email'));
        
        // keep one!
        const toDrop = keys.slice(1);
        console.log(`Found ${keys.length} email indexes. Dropping ${toDrop.length}...`);
        
        for (const k of toDrop) {
            await sequelize.query(`ALTER TABLE users DROP INDEX \`${k}\``);
        }
        console.log('Done cleaning users.');

        process.exit(0);
    } catch(e) {
        console.error(e);
        process.exit(1);
    }
}
clean();
