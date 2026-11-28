const { Project, Task, User, TaskAssignee, TaskFollowup, File, ActivityLog } = require('../models');
const sequelize = require('../config/db');
const { createNotification } = require('../utils/notificationService');

// POST /api/projects
const createProject = async (req, res) => {
    try {
        const { name, description, startDate, dueDate, status } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Project name is required' });
        }

        const newProject = await Project.create({ name, description, startDate, dueDate, status });

        // Notifications (Async)
        const io = req.app.get('socketio');
        User.findAll({
            where: {
                role: { [require('sequelize').Op.in]: ['Admin', 'Manager'] }
            }
        }).then(users => {
            users.forEach(u => {
                createNotification(io, {
                    userId: u.id,
                    type: 'INFO',
                    title: 'New Project Created',
                    message: `A new project has been created: ${name}`,
                    targetId: newProject.id
                }).catch(err => console.error('Project Notification Error:', err));
            });
        }).catch(err => console.error('User Fetch Error for Project Notification:', err));

        res.status(201).json({
            message: 'Project created successfully',
            project: newProject
        });
    } catch (error) {
        console.error('Error creating project:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/projects
const getAllProjects = async (req, res) => {
    try {
        const projects = await Project.findAll({
            attributes: {
                include: [
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM tasks AS task
                            WHERE task.projectId = Project.id
                        )`),
                        'totalTasks'
                    ],
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM tasks AS task
                            WHERE task.projectId = Project.id AND task.status = 'Completed'
                        )`),
                        'completedTasks'
                    ],
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM tasks AS task
                            WHERE task.projectId = Project.id AND task.status = 'Pending'
                        )`),
                        'pendingTasks'
                    ],
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM tasks AS task
                            WHERE task.projectId = Project.id AND task.status = 'In Progress'
                        )`),
                        'inProgressTasks'
                    ]
                ]
            },
            order: [['createdAt', 'DESC']]
        });

        const projectsWithProgress = projects.map(p => {
            const project = p.toJSON();
            const total = parseInt(project.totalTasks) || 0;
            const completed = parseInt(project.completedTasks) || 0;
            project.progress = total > 0 ? Math.round((completed / total) * 100) : 0;
            return project;
        });

        res.status(200).json(projectsWithProgress);
    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/projects/:id
const getProjectById = async (req, res) => {
    try {
        const { id } = req.params;

        const project = await Project.findByPk(id);
        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Get all tasks (parent-level) for this project with their assignees and followups
        const tasks = await Task.findAll({
            where: { projectId: id, parentId: null },
            include: [
                { model: User, as: 'assignees', attributes: ['id', 'name', 'role'], through: { attributes: [] } },
                { model: User, as: 'followups', attributes: ['id', 'name', 'role'], through: { attributes: [] } },
                { model: User, as: 'creator', attributes: ['id', 'name'] },
                {
                    model: Task,
                    as: 'subTasks',
                    include: [
                        { model: User, as: 'assignees', attributes: ['id', 'name', 'role'], through: { attributes: [] } },
                        { model: User, as: 'followups', attributes: ['id', 'name', 'role'], through: { attributes: [] } }
                    ]
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        // Compute stats
        const allTasks = await Task.findAll({ where: { projectId: id } });
        const parentTasks = allTasks.filter(t => !t.parentId);
        const subTasks = allTasks.filter(t => !!t.parentId);

        const stats = {
            totalTasks: parentTasks.length,
            totalSubTasks: subTasks.length,
            totalAll: allTasks.length,
            pending: allTasks.filter(t => t.status === 'Pending').length,
            inProgress: allTasks.filter(t => t.status === 'In Progress').length,
            completed: allTasks.filter(t => t.status === 'Completed').length
        };
        stats.progress = stats.totalAll > 0 ? Math.round((stats.completed / stats.totalAll) * 100) : 0;

        // Collect unique assignees and followups across all tasks
        const assigneeMap = {};
        const followupMap = {};

        for (const task of tasks) {
            if (task.assignees) {
                task.assignees.forEach(a => { assigneeMap[a.id] = a; });
            }
            if (task.followups) {
                task.followups.forEach(f => { followupMap[f.id] = f; });
            }
            if (task.subTasks) {
                for (const sub of task.subTasks) {
                    if (sub.assignees) sub.assignees.forEach(a => { assigneeMap[a.id] = a; });
                    if (sub.followups) sub.followups.forEach(f => { followupMap[f.id] = f; });
                }
            }
        }

        res.status(200).json({
            ...project.toJSON(),
            tasks,
            stats,
            allAssignees: Object.values(assigneeMap),
            allFollowups: Object.values(followupMap)
        });
    } catch (error) {
        console.error('Error fetching project by id:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// PUT /api/projects/:id
const updateProject = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, startDate, dueDate, status } = req.body;

        const project = await Project.findByPk(id);
        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        if (name !== undefined) project.name = name;
        if (description !== undefined) project.description = description;
        if (startDate !== undefined) project.startDate = startDate;
        if (dueDate !== undefined) project.dueDate = dueDate;
        if (status !== undefined) project.status = status;

        await project.save();

        res.status(200).json({ message: 'Project updated successfully', project });
    } catch (error) {
        console.error('Error updating project:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        const project = await Project.findByPk(id);
        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        await project.destroy();
        res.status(200).json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// File Management
const uploadProjectFile = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file provided.' });

        const file = await File.create({
            name: req.file.originalname,
            url: `/uploads/tasks/${req.file.filename}`, // Using same uploads folder for simplicity
            type: req.file.mimetype,
            size: req.file.size,
            projectId: req.params.projectId,
            uploadedBy: req.user.userId || req.user.id
        });

        // Log activity
        await ActivityLog.create({
            userId: req.user.userId || req.user.id,
            action: 'UPLOAD_PROJECT_FILE',
            details: `Uploaded file: ${req.file.originalname} to project #${req.params.projectId}`
        });

        res.status(201).json(file);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const getProjectFiles = async (req, res) => {
    try {
        const { projectId } = req.params;
        const files = await File.findAll({
            where: { projectId },
            include: [{ model: User, as: 'uploader', attributes: ['id', 'name'] }],
            order: [['createdAt', 'DESC']]
        });
        res.json(files);
    } catch (err) {
        console.error('Error in getProjectFiles:', err);
        res.status(500).json({ 
            error: 'Failed to fetch project files',
            details: err.message,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
};

module.exports = {
    createProject,
    getAllProjects,
    getProjectById,
    updateProject,
    deleteProject,
    uploadProjectFile,
    getProjectFiles
};
