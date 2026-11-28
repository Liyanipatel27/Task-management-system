const sequelize = require('./src/config/db');

async function test() {
    try {
        const columns = await sequelize.getQueryInterface().describeTable('tasks');
        console.log(JSON.stringify(Object.keys(columns), null, 2));
    } catch (err) {
        console.error(err);
    } finally {
        await sequelize.close();
    }
}

test();
