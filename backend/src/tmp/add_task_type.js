const sequelize = require('../config/db');

async function fixTaskSchema() {
    try {
        const [results] = await sequelize.query("SHOW COLUMNS FROM tasks LIKE 'type'");
        if (results.length === 0) {
            console.log('Adding type column to tasks table...');
            await sequelize.query("ALTER TABLE tasks ADD COLUMN type ENUM('General', 'Daily') DEFAULT 'General'");
            console.log('Column added successfully.');
        } else {
            console.log('type column already exists.');
        }
    } catch (err) {
        console.error('Error fixing task schema:', err);
    } finally {
        process.exit();
    }
}

fixTaskSchema();
