require('dotenv').config({ path: './backend/.env' });
const { User } = require('./backend/src/models');
const sequelize = require('./backend/src/config/db');

async function checkUsers() {
    try {
        await sequelize.authenticate();
        const users = await User.findAll({ attributes: ['id', 'name', 'role'] });
        console.log('--- USERS IN DATABASE ---');
        users.forEach(u => console.log(`${u.id}: ${u.name} (${u.role})`));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkUsers();
