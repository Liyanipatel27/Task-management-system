require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const Role = require('../src/models/Role');
const Permission = require('../src/models/Permission');
const RolePermission = require('../src/models/RolePermission');
const sequelize = require('../src/config/db');

async function seed() {
    try {
        await sequelize.authenticate();
        console.log('Database connected.');

        console.log('Synchronizing tables...');
        await sequelize.sync({ alter: true }); // Ensure tables like permissions, roles, etc. exist with correct columns

        // 1. Create Permissions
        const permissions = [
            { name: 'users:manage', description: 'Create, update, delete users' },
            { name: 'tasks:monitor', description: 'View and manage all system tasks' },
            { name: 'meetings:control', description: 'View and manage all meetings' },
            { name: 'logs:view', description: 'View activity and security logs' }
        ];

        const createdPermissions = await Promise.all(
            permissions.map(p => Permission.findOrCreate({ where: { name: p.name }, defaults: p }))
        );

        // 2. Create Roles
        const roles = [
            { name: 'Admin', description: 'Full system access' },
            { name: 'Manager', description: 'Team and task management' },
            { name: 'Employee', description: 'Standard user access' }
        ];

        const [adminRole] = await Role.findOrCreate({ where: { name: 'Admin' }, defaults: roles[0] });
        const [managerRole] = await Role.findOrCreate({ where: { name: 'Manager' }, defaults: roles[1] });
        const [employeeRole] = await Role.findOrCreate({ where: { name: 'Employee' }, defaults: roles[2] });

        // 3. Assign Permissions to Admin
        const permIds = createdPermissions.map(p => p[0].id);
        await Promise.all(permIds.map(permId => 
            RolePermission.findOrCreate({ where: { roleId: adminRole.id, permissionId: permId } })
        ));

        // 4. Assign some permissions to Manager
        const managerPerms = createdPermissions.filter(p => p[0].name === 'tasks:monitor').map(p => p[0].id);
        await Promise.all(managerPerms.map(permId => 
            RolePermission.findOrCreate({ where: { roleId: managerRole.id, permissionId: permId } })
        ));

        console.log('Seeding completed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
}

seed();
