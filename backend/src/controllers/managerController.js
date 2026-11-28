const { Project, Task, User, TaskAssignee, Comment, Notification, Meeting, MeetingParticipant, File } = require('../models');
const { createNotification } = require('../utils/notificationService');
const { Op } = require('sequelize');

// Project Management (Isolated to Manager)
const getManagerProjects = async (req, res) => {
    try {
        const managerId = req.user.id || req.user.userId;
        const projects = await Project.findAll({
            where: { managerId },
            include: [{ model: Task, as: 'tasks' }],
            order: [['createdAt', 'DESC']]
        });
        res.json(projects);
    } catch (err) {
        console.error('getManagerProjects Error:', err);
        res.status(500).json({ error: 'Failed to fetch projects', details: err.message });
    }
};

const createManagerProject = async (req, res) => {
    try {
        const { name, description, startDate, dueDate, modules } = req.body;
        const project = await Project.create({
            name,
            description,
            startDate,
            dueDate,
            modules,
            managerId: req.user.id
        });
        res.status(201).json(project);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const updateManagerProject = async (req, res) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({ where: { id, managerId: req.user.id } });
        if (!project) return res.status(404).json({ error: 'Project not found' });

        await project.update(req.body);
        res.json(project);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const deleteManagerProject = async (req, res) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({ where: { id, managerId: req.user.id } });
        if (!project) return res.status(404).json({ error: 'Project not found' });

        await project.destroy();
        res.json({ message: 'Project deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete project' });
    }
};

// Team Management
const getManagerTeam = async (req, res) => {
    try {
        const managerId = req.user.id || req.user.userId;
        // Fetch all unique employees assigned to manager's projects
        const projects = await Project.findAll({
            where: { managerId },
            attributes: ['id']
        });
        const projectIds = projects.map(p => p.id);

        const tasks = await Task.findAll({
            where: { projectId: projectIds },
            include: [{
                model: User,
                as: 'assignees',
                attributes: ['id', 'name', 'email', 'role', 'status'],
                through: { attributes: [] }
            }]
        });

        const teamMap = new Map();
        tasks.forEach(task => {
            task.assignees?.forEach(user => {
                teamMap.set(user.id, user);
            });
        });

        res.json(Array.from(teamMap.values()));
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch team members' });
    }
};

// Task Management (In Manager's Projects)
const getManagerTasks = async (req, res) => {
    try {
        const { projectId } = req.query;
        const whereClause = {};
        const managerId = req.user.id || req.user.userId;
        if (projectId) {
            // Verify project belongs to manager
            const project = await Project.findOne({ where: { id: projectId, managerId } });
            if (!project) return res.status(403).json({ error: 'Access denied' });
            whereClause.projectId = projectId;
        } else {
            // Fetch all tasks in manager's projects
            const projects = await Project.findAll({ where: { managerId }, attributes: ['id'] });
            whereClause.projectId = projects.map(p => p.id);
        }

        const tasks = await Task.findAll({
            where: whereClause,
            include: [
                { model: Project, as: 'project', attributes: ['name'] },
                { model: User, as: 'assignees', attributes: ['id', 'name'], through: { attributes: [] } },
                { model: Task, as: 'subTasks' }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
};

const createManagerTask = async (req, res) => {
    try {
        const { title, description, status, priority, dueDate, projectId, parentId, assignees } = req.body;
        
        const managerId = req.user.id || req.user.userId;
        
        // Check project ownership
        const project = await Project.findOne({ where: { id: projectId, managerId } });
        if (!project) return res.status(403).json({ error: 'Forbidden: Project not managed by you' });

        const task = await Task.create({
            title, description, status, priority, dueDate, projectId, parentId,
            userId: req.user.id // Creator
        });

        if (assignees && assignees.length > 0) {
            await task.setAssignees(assignees);
            // Notify Assignees
            const io = req.app.get('socketio');
            await Promise.all(assignees.map(userId => 
                createNotification(io, {
                    userId,
                    type: 'Task',
                    title: 'New Mission Assigned Balance',
                    message: `Strategic Task: ${title} has been assigned to you.`,
                    targetId: task.id
                })
            ));
        }

        res.status(201).json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const updateManagerTask = async (req, res) => {
    try {
        const { id } = req.params;
        const managerId = req.user.id || req.user.userId;
        const task = await Task.findOne({
            where: { id },
            include: [{ model: Project, as: 'project', where: { managerId } }]
        });
        if (!task) return res.status(404).json({ error: 'Task not found in your projects' });

        await task.update(req.body);
        if (req.body.assignees) {
            await task.setAssignees(req.body.assignees);
        }
        res.json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const deleteManagerTask = async (req, res) => {
    try {
        const { id } = req.params;
        const task = await Task.findOne({
            where: { id },
            include: [{ model: Project, as: 'project', where: { managerId: req.user.id } }]
        });
        if (!task) return res.status(404).json({ error: 'Task not found' });

        await task.destroy();
        res.json({ message: 'Task deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
};

const addTaskComment = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { text, attachments } = req.body;
        
        // Verify task context
        const task = await Task.findOne({
            where: { id: taskId },
            include: [{ model: Project, as: 'project', where: { managerId: req.user.id } }]
        });
        if (!task) return res.status(403).json({ error: 'Forbidden' });

        const comment = await Comment.create({
            text,
            taskId,
            userId: req.user.id,
            attachments
        });

        res.status(201).json(comment);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

// Meeting Management
const getManagerMeetings = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;
        const meetings = await Meeting.findAll({
            where: {
                [Op.or]: [
                    { organizerId: userId },
                    { '$participants.id$': userId }
                ]
            },
            include: [{ model: User, as: 'participants', attributes: ['id', 'name'] }],
            order: [['date', 'ASC'], ['startTime', 'ASC']]
        });
        res.json(meetings);
    } catch (err) {
        console.error('getManagerMeetings Error:', err);
        res.status(500).json({ error: 'Failed to fetch meetings', details: err.message });
    }
};

const createManagerMeeting = async (req, res) => {
    try {
        const { title, agenda, startTime, endTime, participants } = req.body;

        const managerId = req.user.id || req.user.userId;
        // Conflict Detection
        const conflict = await MeetingParticipant.findOne({
            where: { userId: participants },
            include: [{
                model: Meeting,
                as: 'meeting',
                where: {
                    date: new Date(startTime).toISOString().split('T')[0],
                    [Op.or]: [
                        { startTime: { [Op.between]: [
                            new Date(startTime).toLocaleTimeString('en-GB', { hour12: false }),
                            new Date(endTime).toLocaleTimeString('en-GB', { hour12: false })
                        ] } },
                        { endTime: { [Op.between]: [
                            new Date(startTime).toLocaleTimeString('en-GB', { hour12: false }),
                            new Date(endTime).toLocaleTimeString('en-GB', { hour12: false })
                        ] } }
                    ]
                }
            }]
        });

        if (conflict) {
            return res.status(409).json({ error: 'Conflict detected: Some participants already have a meeting at this time.' });
        }

        const meeting = await Meeting.create({
            title, 
            agenda, 
            date: new Date(startTime).toISOString().split('T')[0],
            startTime: new Date(startTime).toLocaleTimeString('en-GB', { hour12: false }),
            endTime: new Date(endTime).toLocaleTimeString('en-GB', { hour12: false }),
            organizerId: managerId,
            status: 'Scheduled'
        });

        if (participants && participants.length > 0) {
            await meeting.setParticipants(participants);
            // Notify Participants
            const io = req.app.get('socketio');
            await Promise.all(participants.map(userId => 
                createNotification(io, {
                    userId,
                    type: 'Meeting',
                    title: 'Strategic Sync Summoned',
                    message: `Invitation received for: ${title}`,
                    targetId: meeting.id
                })
            ));
        }

        res.status(201).json(meeting);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const updateManagerMeeting = async (req, res) => {
    try {
        const { id } = req.params;
        const meeting = await Meeting.findOne({ where: { id, organizerId: managerId } });
        if (!meeting) return res.status(404).json({ error: 'Meeting not found' });

        if (req.body.startTime) req.body.date = new Date(req.body.startTime).toISOString().split('T')[0];
        
        await meeting.update(req.body);
        res.json(meeting);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const getMeetingAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const participants = await MeetingParticipant.findAll({
            where: { meetingId: id },
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'role'] }]
        });
        res.json(participants);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
};

const getManagerPerformance = async (req, res) => {
    try {
        const managerId = req.user.id || req.user.userId;
        const projects = await Project.findAll({ where: { managerId }, attributes: ['id'] });
        const projectIds = projects.map(p => p.id);

        const tasks = await Task.findAll({
            where: { projectId: projectIds },
            attributes: ['id', 'status', 'dueDate', 'createdAt'],
            include: [{ model: User, as: 'assignees', attributes: ['id', 'name'] }]
        });

        const stats = {
            totalTasks: tasks.length,
            completed: tasks.filter(t => t.status === 'Completed').length,
            delayed: tasks.filter(t => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < new Date()).length,
            performanceByEmployee: {}
        };

        tasks.forEach(task => {
            task.assignees?.forEach(emp => {
                if (!stats.performanceByEmployee[emp.name]) stats.performanceByEmployee[emp.name] = { total: 0, completed: 0 };
                stats.performanceByEmployee[emp.name].total++;
                if (task.status === 'Completed') stats.performanceByEmployee[emp.name].completed++;
            });
        });

        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch performance stats' });
    }
};

const approveTask = async (req, res) => {
    try {
        const { id } = req.params;
        const task = await Task.findOne({
            where: { id },
            include: [{ model: Project, as: 'project', where: { managerId: req.user.id } }]
        });
        if (!task) return res.status(404).json({ error: 'Task not found' });

        await task.update({ status: 'Completed' });
        res.json({ message: 'Task approved and marked as completed' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const rejectTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { feedback } = req.body;
        const task = await Task.findOne({
            where: { id },
            include: [{ model: Project, as: 'project', where: { managerId: req.user.id } }]
        });
        if (!task) return res.status(404).json({ error: 'Task not found' });

        await task.update({ status: 'In Progress' }); // Send back to in progress
        if (feedback) {
            await Comment.create({
                text: `REJECTED: ${feedback}`,
                taskId: id,
                userId: req.user.id
            });
        }
        res.json({ message: 'Task rejected and returned to personnel' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const getCalendarEvents = async (req, res) => {
    try {
        const managerId = req.user.id || req.user.userId;
        const projects = await Project.findAll({ where: { managerId }, attributes: ['id'] });
        const projectIds = projects.map(p => p.id);

        const [tasks, meetings] = await Promise.all([
            Task.findAll({
                where: { projectId: projectIds, dueDate: { [Op.ne]: null } },
                attributes: ['id', 'title', 'dueDate', 'status', 'priority']
            }),
            Meeting.findAll({
                where: {
                    [Op.or]: [
                        { organizerId: managerId },
                        { '$participants.id$': managerId }
                    ]
                },
                include: [{ model: User, as: 'participants', attributes: ['id'] }],
                attributes: ['id', 'title', 'date', 'startTime', 'endTime', 'status']
            })
        ]);

        const events = [
            ...tasks.map(t => ({
                id: `task-${t.id}`,
                title: `DEADLINE: ${t.title}`,
                start: t.dueDate,
                allDay: true,
                type: 'Task',
                meta: t
            })),
            ...meetings.map(m => ({
                id: `meeting-${m.id}`,
                title: `SYNC: ${m.title}`,
                start: `${m.date}T${m.startTime}`,
                end: `${m.date}T${m.endTime}`,
                type: 'Meeting',
                meta: m
            }))
        ];

        res.json(events);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const getManagerAnalytics = async (req, res) => {
    try {
        const managerId = req.user.id || req.user.userId;
        const projects = await Project.findAll({
            where: { managerId },
            attributes: ['id', 'name', 'status'],
            include: [{ model: Task, as: 'tasks', attributes: ['id', 'status'] }]
        });

        const analytics = projects.map(p => {
            const total = p.tasks.length;
            const completed = p.tasks.filter(t => t.status === 'Completed').length;
            return {
                id: p.id,
                name: p.name,
                status: p.status,
                completionPercentage: total > 0 ? Math.round((completed / total) * 100) : 0
            };
        });

        res.json(analytics);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
};

module.exports = {
    getManagerProjects,
    createManagerProject,
    updateManagerProject,
    deleteManagerProject,
    getManagerTeam,
    getManagerTasks,
    createManagerTask,
    updateManagerTask,
    deleteManagerTask,
    addTaskComment,
    getManagerMeetings,
    createManagerMeeting,
    updateManagerMeeting,
    getMeetingAttendance,
    getManagerPerformance,
    getManagerAnalytics,
    approveTask,
    rejectTask,
    getCalendarEvents
};
