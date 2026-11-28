const bcrypt = require('bcrypt');
const User = require('../src/models/User');
const sequelize = require('../src/config/db');

async function seedAdminUser() {
    try {
        await sequelize.authenticate();
        console.log('Database connected.');

        const email = 'admin@gmail.com';
        const password = 'Admin@123';
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [user, created] = await User.findOrCreate({
            where: { email },
            defaults: {
                name: 'System Admin',
                email,
                password: hashedPassword,
                role: 'Admin',
                isActive: true
            }
        });

        if (created) {
            console.log('Admin user created successfully.');
        } else {
            console.log('Admin user already exists.');
        }
        process.exit(0);
    } catch (err) {
        console.error('Seeding admin user failed:', err);
        process.exit(1);
    }
}

seedAdminUser();
