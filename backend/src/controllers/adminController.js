const { User, Role, ActivityLog, Notification, SystemSetting, Task, Meeting, Project, Permission, LoginHistory } = require('../models');
const { createNotification } = require('../utils/notificationService');
const bcrypt = require('bcrypt');

const getAllUsersAdmin = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: { exclude: ['password'] },
            order: [['createdAt', 'DESC']]
        });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};

const createUserAdmin = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: role || 'Employee'
        });
        const userResponse = user.toJSON();
        delete userResponse.password;
        res.status(201).json(userResponse);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const updateUserAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, role, isActive } = req.body;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        if (name) user.name = name;
        if (email) user.email = email;
        if (role) user.role = role;
        if (isActive !== undefined) user.isActive = isActive;

        await user.save();
        res.json({ message: 'User updated successfully', user });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const deleteUserAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        await user.destroy();
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete user' });
    }
};

const resetPasswordAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { newPassword } = req.body;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.json({ message: 'Password reset successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reset password' });
    }
};


const getSystemStats = async (req, res) => {
    try {
        const totalUsers = await User.count();
        const activeUsers = await User.count({ where: { status: 'Online' } });
        const pendingTasks = await Task.count({ where: { status: ['Pending', 'In Progress'] } });
        const completedTasks = await Task.count({ where: { status: 'Completed' } });
        const totalMeetings = await Meeting.count();
        const totalProjects = await Project.count();

        res.json({
            totalUsers,
            activeUsers,
            pendingTasks,
            completedTasks,
            totalMeetings,
            totalProjects
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
};

const getAllProjectsAdmin = async (req, res) => {
    try {
        const projects = await Project.findAll({
            include: [{ model: User, as: 'manager', attributes: ['name', 'email'] }],
            order: [['createdAt', 'DESC']]
        });
        res.json(projects);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch projects' });
    }
};

const getAllTasksAdmin = async (req, res) => {
    try {
        const tasks = await Task.findAll({
            include: [
                { model: User, as: 'creator', attributes: ['name', 'email'] },
                { model: Project, as: 'project', attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
};

const getAllMeetingsAdmin = async (req, res) => {
    try {
        const meetings = await Meeting.findAll({
            include: [{ model: User, as: 'organizer', attributes: ['name', 'email'] }],
            order: [['startTime', 'DESC']]
        });
        res.json(meetings);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch meetings' });
    }
};

const getActivityLogsAdmin = async (req, res) => {
    try {
        const { action, targetType, userId, startDate, endDate } = req.query;
        const { Op } = require('sequelize');
        const where = {};
        
        if (action && action !== 'All') where.action = action;
        if (targetType && targetType !== 'All') where.targetType = targetType;
        if (userId && userId !== 'All') where.userId = userId;
        
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) where.createdAt[Op.gte] = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                where.createdAt[Op.lte] = end;
            }
        }

        const logs = await ActivityLog.findAll({
            where,
            include: [{ model: User, as: 'user', attributes: ['name', 'email', 'role'] }],
            order: [['createdAt', 'DESC']],
            limit: 500
        });
        res.json(logs);
    } catch (err) {
        console.error('Audit Log Error:', err);
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
};

const getLoginHistoryAdmin = async (req, res) => {
    try {
        const history = await LoginHistory.findAll({
            include: [{ model: User, as: 'user', attributes: ['name', 'email'] }],
            order: [['createdAt', 'DESC']],
            limit: 100
        });
        res.json(history);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch login history' });
    }
};
const updateTaskStatusAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        task.status = status;
        await task.save();
        res.json(task);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update task status' });
    }
};

const cancelMeetingAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const meeting = await Meeting.findByPk(id);
        if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
        await meeting.destroy();
        res.json({ message: 'Meeting cancelled/deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to cancel meeting' });
    }
};
const broadcastMessageAdmin = async (req, res) => {
    try {
        const { title, message, type } = req.body;
        const users = await User.findAll({ attributes: ['id'] });
        const io = req.app.get('socketio');

        const notifications = await Promise.all(users.map(user => 
            createNotification(io, {
                userId: user.id,
                type: type || 'Broadcast',
                title,
                message
            })
        ));

        res.status(201).json({ message: 'Broadcast successful', count: notifications.length });
    } catch (err) {
        res.status(500).json({ error: 'Failed to broadcast message' });
    }
};

const exportStatsAdmin = async (req, res) => {
    try {
        const users = await User.findAll({ attributes: ['name', 'email', 'role', 'isActive', 'createdAt'] });
        const tasks = await Task.findAll({ attributes: ['title', 'status', 'createdAt'] });
        
        let csv = 'Type,Name/Title,Detail,Status,Date\n';
        users.forEach(u => {
            csv += `User,"${u.name}","${u.email}",${u.isActive ? 'Active' : 'Inactive'},"${u.createdAt}"\n`;
        });
        tasks.forEach(t => {
            csv += `Task,"${t.title}",N/A,${t.status},"${t.createdAt}"\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=system_report.csv');
        res.status(200).send(csv);
    } catch (err) {
        res.status(500).json({ error: 'Failed to export report' });
    }
};

const forceLogoutAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        user.lastLogoutAt = new Date();
        await user.save();
        res.json({ message: 'User forced to logout successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to force logout' });
    }
};

const forceLogoutAllAdmin = async (req, res) => {
    try {
        const { Op } = require('sequelize');
        await User.update(
            { lastLogoutAt: new Date() },
            { where: { role: { [Op.ne]: 'Admin' } } }
        );
        res.json({ message: 'All non-admin users forced to logout' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to force logout all' });
    }
};

const getSystemSettingsAdmin = async (req, res) => {
    try {
        const settings = await SystemSetting.findAll();
        res.json(settings);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
};

const updateSystemSettingAdmin = async (req, res) => {
    try {
        const { key, value } = req.body;
        const [setting, created] = await SystemSetting.findOrCreate({
            where: { key },
            defaults: { value }
        });
        
        if (!created) {
            setting.value = value;
            await setting.save();
        }
        res.json({ message: 'Setting updated successfully', setting });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update setting' });
    }
};

const getAllRolesAdmin = async (req, res) => {
    try {
        const roles = await Role.findAll({
            include: [{ model: Permission, as: 'permissions' }]
        });
        res.json(roles);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch roles' });
    }
};

const createRoleAdmin = async (req, res) => {
    try {
        const { name, description, permissions } = req.body;
        const role = await Role.create({ name, description });
        
        if (permissions && permissions.length > 0) {
            await role.setPermissions(permissions);
        }
        
        const roleWithPermissions = await Role.findByPk(role.id, {
            include: [{ model: Permission, as: 'permissions' }]
        });
        res.status(201).json(roleWithPermissions);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const updateRoleAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, permissions } = req.body;
        const role = await Role.findByPk(id);
        if (!role) return res.status(404).json({ error: 'Role not found' });

        if (name) role.name = name;
        if (description) role.description = description;
        await role.save();

        if (permissions) {
            await role.setPermissions(permissions);
        }

        const updatedRole = await Role.findByPk(id, {
            include: [{ model: Permission, as: 'permissions' }]
        });
        res.json(updatedRole);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const deleteRoleAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const role = await Role.findByPk(id);
        if (!role) return res.status(404).json({ error: 'Role not found' });
        await role.destroy();
        res.json({ message: 'Role deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete role' });
    }
};

const getAllPermissionsAdmin = async (req, res) => {
    try {
        const permissions = await Permission.findAll();
        res.json(permissions);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch permissions' });
    }
};

const getUserTrainingStatsAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { TrainingProgress, TrainingModule, TrainingQuiz } = require('../models');
        const progress = await TrainingProgress.findAll({
            where: { userId: id },
            include: [{
                model: TrainingModule,
                as: 'module',
                attributes: ['title'],
                include: [{ model: TrainingQuiz, as: 'quiz', attributes: ['title', 'passPercentage'] }]
            }]
        });
        res.json(progress);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch training stats' });
    }
};

module.exports = {
    getAllUsersAdmin,
    createUserAdmin,
    updateUserAdmin,
    deleteUserAdmin,
    resetPasswordAdmin,
    getSystemStats,
    getAllProjectsAdmin,
    getAllTasksAdmin,
    getAllMeetingsAdmin,
    getActivityLogsAdmin,
    getLoginHistoryAdmin,
    updateTaskStatusAdmin,
    cancelMeetingAdmin,
    broadcastMessageAdmin,
    exportStatsAdmin,
    forceLogoutAdmin,
    forceLogoutAllAdmin,
    getSystemSettingsAdmin,
    updateSystemSettingAdmin,
    getAllRolesAdmin,
    createRoleAdmin,
    updateRoleAdmin,
    deleteRoleAdmin,
    getAllPermissionsAdmin,
    getUserTrainingStatsAdmin
};
