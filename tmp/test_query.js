const { Task, User } = require('./backend/src/models');
const sequelize = require('./backend/src/config/db');

async function test() {
    try {
        console.log('Testing Task.findAll query...');
        const tasks = await Task.findAll({
            where: { parentId: null },
            include: [
                { model: User, as: 'assignees', attributes: ['id', 'name'] },
                { 
                    model: Task, 
                    as: 'subTasks', 
                    attributes: ['id', 'title', 'status'],
                    include: [{ model: User, as: 'assignees', attributes: ['id', 'name'] }] 
                }
            ]
        });
        console.log('Query successful! Count:', tasks.length);
    } catch (err) {
        console.error('Query FAILED!');
        console.error(err);
    } finally {
        await sequelize.close();
    }
}

test();
