const sequelize = require('../config/db');

async function fixTaskSchema() {
    try {
        const [results] = await sequelize.query("SHOW COLUMNS FROM tasks LIKE 'startDate'");
        if (results.length === 0) {
            console.log('Adding startDate column to tasks table...');
            await sequelize.query("ALTER TABLE tasks ADD COLUMN startDate DATE AFTER dueDate");
            console.log('Column added successfully.');
        } else {
            console.log('startDate column already exists.');
        }
    } catch (err) {
        console.error('Error fixing task schema:', err);
    } finally {
        process.exit();
    }
}

fixTaskSchema();
