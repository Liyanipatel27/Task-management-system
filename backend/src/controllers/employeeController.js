const { Task, Comment, File, TimeLog, User, Project, Meeting, MeetingParticipant } = require('../models');
const { Op } = require('sequelize');

const getMyTasks = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;
        const { status, priority } = req.query;

        const where = {};
        if (status) where.status = status;
        if (priority) where.priority = priority;

        const tasks = await Task.findAll({
            where,
            include: [
                {
                    model: User,
                    as: 'assignees',
                    where: { id: userId },
                    attributes: ['id', 'name', 'email'],
                    through: { attributes: [] }
                },
                {
                    model: Project,
                    as: 'project',
                    attributes: ['id', 'name']
                },
                {
                    model: User,
                    as: 'creator',
                    attributes: ['id', 'name']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.json(tasks);
    } catch (error) {
        console.error('Error fetching employee tasks:', error);
        res.status(500).json({ error: 'Failed to fetch tasks', details: error.message });
    }
};

const updateTaskStatus = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { status } = req.body;
        const userId = req.user.id || req.user.userId;

        const task = await Task.findByPk(taskId, {
            include: [{ model: User, as: 'assignees', where: { id: userId } }]
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found or not assigned to you' });
        }

        task.status = status;
        await task.save();

        res.json({ message: 'Task status updated successfully', task });
    } catch (error) {
        console.error('Error updating task status:', error);
        res.status(500).json({ error: 'Failed to update task status' });
    }
};

const addComment = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { text } = req.body;
        const userId = req.user.id || req.user.userId;

        const comment = await Comment.create({
            taskId,
            userId,
            text
        });

        res.status(201).json(comment);
    } catch (error) {
        console.error('Error adding comment:', error);
        res.status(500).json({ error: 'Failed to add comment' });
    }
};

const startTimeLog = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user.id || req.user.userId;

        // Check if there's already an active timer
        const activeLog = await TimeLog.findOne({
            where: { userId, status: 'active' }
        });

        if (activeLog) {
            return res.status(400).json({ error: 'You already have an active timer running' });
        }

        const log = await TimeLog.create({
            taskId,
            userId,
            startTime: new Date(),
            status: 'active'
        });

        res.status(201).json(log);
    } catch (error) {
        console.error('Error starting time log:', error);
        res.status(500).json({ error: 'Failed to start timer' });
    }
};

const stopTimeLog = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;

        const log = await TimeLog.findOne({
            where: { userId, status: 'active' }
        });

        if (!log) {
            return res.status(404).json({ error: 'No active timer found' });
        }

        const endTime = new Date();
        const duration = Math.floor((endTime - log.startTime) / 1000); // duration in seconds

        log.endTime = endTime;
        log.duration = duration;
        log.status = 'stopped';
        await log.save();

        res.json(log);
    } catch (error) {
        console.error('Error stopping time log:', error);
        res.status(500).json({ error: 'Failed to stop timer' });
    }
};

const getStats = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;

        const totalTasks = await Task.count({
            include: [{ model: User, as: 'assignees', where: { id: userId } }]
        });

        const completedTasks = await Task.count({
            where: { status: 'Completed' },
            include: [{ model: User, as: 'assignees', where: { id: userId } }]
        });

        const pendingTasks = await Task.count({
            where: { status: { [Op.ne]: 'Completed' } },
            include: [{ model: User, as: 'assignees', where: { id: userId } }]
        });

        // Get total time spent
        const timeLogs = await TimeLog.findAll({
            where: { userId, status: 'stopped' }
        });
        const totalTimeSeconds = timeLogs.reduce((acc, log) => acc + log.duration, 0);

        res.json({
            totalTasks,
            completedTasks,
            pendingTasks,
            totalTimeHours: (totalTimeSeconds / 3600).toFixed(2)
        });
    } catch (error) {
        console.error('Error fetching employee stats:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
};

module.exports = {
    getMyTasks,
    updateTaskStatus,
    addComment,
    startTimeLog,
    stopTimeLog,
    getStats
};
