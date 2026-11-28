const { Task, User, TaskAssignee, TaskFollowup, Project, ActivityLog, File } = require('../models');
const { sendEmail, getTaskAssignedTemplate } = require('../utils/mailer');
const { logActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');

// POST /api/tasks
const createTask = async (req, res) => {
    try {
        const { title, description, status, priority, dueDate, startDate, projectId, parentId, dependencyId, assigneeIds, followupIds, subTasks, type } = req.body;
        const creatorId = req.user.userId || req.user.id;

        if (!title) {
            return res.status(400).json({ error: 'Task title is required' });
        }

        const newTask = await Task.create({
             title,
             description,
             status: status || 'Not Started',
             priority: priority || 'Medium',
             dueDate,
             startDate,
             projectId: (projectId === "" || projectId === undefined) ? null : projectId,
             parentId: (parentId === "" || parentId === undefined) ? null : parentId,
             dependencyId: (dependencyId === "" || dependencyId === undefined) ? null : dependencyId,
             userId: creatorId,
             type: type || 'General'
         });

        // 1. Create Assignees for Parent
        if (assigneeIds && Array.isArray(assigneeIds)) {
            await Promise.all(assigneeIds.map(uid => TaskAssignee.create({ taskId: newTask.id, userId: uid })));
            // Notifications (Async)
            const io = req.app.get('socketio');
            User.findAll({ where: { id: assigneeIds } }).then(users => {
                users.forEach(u => {
                    if (u.email) {
                        const html = getTaskAssignedTemplate(u.name, title, dueDate);
                        sendEmail(u.email, `Task Assigned: ${title}`, html);
                    }
                    createNotification(io, {
                        userId: u.id,
                        type: 'TASK_ASSIGNED',
                        title: 'New Task Assigned',
                        message: `You have been assigned a new task: ${title}`,
                        targetId: newTask.id
                    }).catch(err => console.error('DB Notification Error:', err));
                });
            }).catch(e => console.error('Notification Error:', e));
        }

        // 2. Create Follow-ups
        if (followupIds && Array.isArray(followupIds)) {
            await Promise.all(followupIds.map(uid => TaskFollowup.create({ taskId: newTask.id, userId: uid })));
        }

        // 3. Create Inline Sub-Tasks
        if (subTasks && Array.isArray(subTasks)) {
            for (const sub of subTasks) {
                if (!sub.title) continue;
                const sTask = await Task.create({
                    title: sub.title,
                    description: sub.description || '',
                    status: 'Pending',
                    priority: sub.priority || newTask.priority,
                    dueDate: sub.dueDate || newTask.dueDate,
                    projectId: newTask.projectId,
                    parentId: newTask.id,
                    userId: creatorId
                });
                
                if (sub.assigneeIds && Array.isArray(sub.assigneeIds)) {
                    await Promise.all(sub.assigneeIds.map(uid => TaskAssignee.create({ taskId: sTask.id, userId: uid })));
                    
                    // Sub-Task Notifications
                    const { getTaskAssignedTemplate, sendEmail } = require('../utils/mailer');
                    const io = req.app.get('socketio');
                    User.findAll({ where: { id: sub.assigneeIds } }).then(users => {
                        users.forEach(u => {
                            if (u.email) {
                                const html = getTaskAssignedTemplate(u.name, `[Sub-Task] ${sub.title}`, sub.dueDate || newTask.dueDate);
                                sendEmail(u.email, `Sub-Task Assigned: ${sub.title}`, html);
                            }
                            createNotification(io, {
                                userId: u.id,
                                type: 'TASK_ASSIGNED',
                                title: 'New Sub-Task Assigned',
                                message: `You have been assigned a sub-task: ${sub.title}`,
                                targetId: sTask.id
                            }).catch(err => console.error('DB Notification Error:', err));
                        });
                    }).catch(e => console.error('Sub-Task Notification Error:', e));
                }
            }
        }

        // --- Log Activity (Task Created) ---
        const assigneesCount = assigneeIds ? assigneeIds.length : 0;
        const userName = req.user.name || 'User';
        await logActivity(creatorId, 'TASK_CREATED', `${userName} created master objective: "${title}" with ${assigneesCount} assignees.`, newTask.id, 'Task');

        res.status(201).json({
            message: 'Task and sub-tasks created successfully',
            task: newTask
        });
    } catch (error) {
        console.error('Error creating task:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/tasks
const getAllTasks = async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        const role = req.user.role;

        const tasks = await Task.findAll({
            where: { parentId: null },
            include: [
                { model: User, as: 'creator', attributes: ['id', 'name'] },
                { model: User, as: 'assignees', attributes: ['id', 'name'] },
                { model: User, as: 'followups', attributes: ['id', 'name'] },
                { 
                    model: Task, 
                    as: 'subTasks', 
                    attributes: ['id', 'title', 'status'],
                    include: [{ model: User, as: 'assignees', attributes: ['id', 'name'] }] 
                }
            ]
        });

        let resultTasks = tasks;
        // Filter tasks so Employees only see tasks they are assigned to, follow-up on, created, or have assigned sub-tasks in
        if (role !== 'Admin' && role !== 'Manager') {
            resultTasks = tasks.filter(task => {
                const isAssignee = task.assignees?.some(a => a.id === userId);
                const isFollowup = task.followups?.some(f => f.id === userId);
                const hasAssignedSubTask = task.subTasks?.some(sub => sub.assignees?.some(a => a.id === userId));
                return isAssignee || isFollowup || hasAssignedSubTask;
            });
        }

        res.status(200).json(resultTasks);
    } catch (error) {
        console.error('Task Retrieval Error:', error);
        res.status(500).json({ error: 'Server Error during synchronization' });
    }
};

// PUT /api/tasks/:id
const updateTaskStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user.userId || req.user.id;
        const userName = req.user.name;

        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const validStatuses = ['Not Started', 'Pending', 'Approved', 'In Progress', 'On Hold', 'Completed', 'Canceled'];
        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const oldStatus = task.status;
        const newStatus = status || task.status;

        console.log(`[StatusUpdate] ID: ${id}, New: ${newStatus}, Old: ${oldStatus}, User: ${userName} (${userId})`);

        task.status = newStatus;
        await task.save();

        if (newStatus === 'Completed' && oldStatus !== 'Completed') {
            const io = req.app.get('socketio');
            createNotification(io, {
                userId: task.userId, // Creator
                type: 'SUCCESS',
                title: 'Task Completed',
                message: `The task "${task.title}" has been marked as completed.`,
                targetId: task.id
            }).catch(e => console.error('Task Completion Notification Error:', e));
        }

        // --- Log Activity (Status Updated) ---
        await logActivity(userId, 'TASK_STATUS_UPDATED', `${userName || 'System'} changed status of "${task.title}" from "${oldStatus}" to "${task.status}"`, id, 'Task');

        res.status(200).json({ message: 'Task status updated', task });
    } catch (error) {
        console.error('Task status update error:', {
            error: error.message,
            stack: error.stack,
            params: req.params,
            body: req.body
        });
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// PATCH /api/tasks/:id/priority
const updateTaskPriority = async (req, res) => {
    try {
        const { id } = req.params;
        const { priority } = req.body;
        const userId = req.user.userId || req.user.id;
        const userName = req.user.name;

        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const oldPriority = task.priority;
        task.priority = priority;
        await task.save();

        // --- Log Activity (Priority Updated) ---
        await logActivity(userId, 'TASK_PRIORITY_UPDATED', `${userName} changed priority of "${task.title}" from ${oldPriority} to ${priority}`, id, 'Task');

        res.status(200).json({ message: 'Task priority updated', task });
    } catch (error) {
        console.error('Priority update error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// PATCH /api/tasks/:id/checklist
const updateTaskChecklist = async (req, res) => {
    try {
        const { id } = req.params;
        const { checklist } = req.body; // Expecting an array of { text: string, completed: boolean }
        const userId = req.user.userId || req.user.id;
        const userName = req.user.name;

        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        if (!Array.isArray(checklist)) {
            return res.status(400).json({ error: 'Checklist must be an array' });
        }

        task.checklist = checklist;
        await task.save();

        // --- Log Activity (Checklist Updated) ---
        await logActivity(userId, 'TASK_CHECKLIST_UPDATED', `${userName} updated checklist for "${task.title}"`, id, 'Task');

        res.status(200).json({ message: 'Task checklist updated', task });
    } catch (error) {
        console.error('Checklist update error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
    try {
        const { id } = req.params;
        const task = await Task.findByPk(id, {
            include: [
                { model: User, as: 'creator', attributes: ['id', 'name', 'profilePhoto'] },
                { model: User, as: 'assignees', attributes: ['id', 'name', 'email', 'status', 'role', 'profilePhoto'] },
                { model: User, as: 'followups', attributes: ['id', 'name', 'email', 'status', 'role', 'profilePhoto'] },
                { 
                    model: Task, 
                    as: 'subTasks', 
                    include: [{ model: User, as: 'assignees', attributes: ['id', 'name', 'profilePhoto'] }] 
                },
                { model: Task, as: 'parentTask', attributes: ['id', 'title'] },
                { model: Task, as: 'dependsOn', attributes: ['id', 'title', 'status'] }
            ]
        });
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const userId = req.user.userId || req.user.id;
        const role = req.user.role;

        if (role !== 'Admin' && role !== 'Manager') {
            const isAssignee = task.assignees?.some(a => a.id === userId);
            const isFollowup = task.followups?.some(f => f.id === userId);
            const hasAssignedSubTask = task.subTasks?.some(sub => sub.assignees?.some(a => a.id === userId));
            if (!isAssignee && !isFollowup && !hasAssignedSubTask) {
                return res.status(403).json({ error: 'Unauthorized to view this task. You must be directly assigned or selected as a watcher.' });
            }
        }

        res.status(200).json(task);
    } catch (error) {
        console.error('Error fetching task details:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

const getDailyTasks = async (req, res) => {
    try {
        const { date } = req.query; 
        const userId = req.user.userId || req.user.id;
        const tasks = await Task.findAll({
            where: {
                userId,
                type: 'Daily',
                startDate: date
            },
            order: [['createdAt', 'ASC']]
        });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch daily tasks' });
    }
};

const getDailyReport = async (req, res) => {
    try {
        const { date } = req.query;
        const tasks = await Task.findAll({
            where: {
                type: 'Daily',
                startDate: date
            },
            include: [{ model: User, as: 'creator', attributes: ['id', 'name', 'role'] }],
            order: [['createdAt', 'ASC']]
        });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch daily report' });
    }
};

const updateTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, status, priority, dueDate, startDate, projectId, dependencyId, assigneeIds, followupIds } = req.body;
        const userId = req.user.userId || req.user.id;
        const userRole = req.user.role;

        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        // Ownership/Permission Check: Only Admin or Creator can edit core details
        if (userRole !== 'Admin' && task.userId !== userId) {
            return res.status(403).json({ error: 'Unauthorized: Only the creator or Admin can edit this task.' });
        }

        await task.update({
            title: title || task.title,
            description: description || task.description,
            status: status || task.status,
            priority: priority || task.priority,
            dueDate: dueDate || task.dueDate,
            startDate: startDate || task.startDate,
            projectId: (projectId === "" || projectId === undefined) ? null : projectId,
            dependencyId: (dependencyId === "" || dependencyId === undefined) ? null : dependencyId
        });

        // Update Assignees if provided
        if (assigneeIds) {
            await task.setAssignees(assigneeIds);
        }

        // Update Follow-ups if provided
        if (followupIds) {
            await task.setFollowups(followupIds);
        }

        res.status(200).json({ message: 'Task updated successfully', task });
    } catch (error) {
        console.error('Update Task Error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId || req.user.id;
        const userRole = req.user.role;

        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });
        
        // Ownership check: Admin can delete anything, others can only delete their own tasks
        if (userRole !== 'Admin' && task.userId !== userId) {
            return res.status(403).json({ error: 'Unauthorized: You can only delete tasks you created.' });
        }

        await task.destroy();
        res.json({ message: 'Task deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Server Error' });
    }
};

// File Management
const uploadTaskFile = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file provided.' });

        const file = await File.create({
            name: req.file.originalname,
            url: `/uploads/tasks/${req.file.filename}`,
            type: req.file.mimetype,
            size: req.file.size,
            taskId: req.params.taskId,
            uploadedBy: req.user.userId || req.user.id
        });

        // Log activity
        await ActivityLog.create({
            userId: req.user.userId || req.user.id,
            action: 'UPLOAD_FILE',
            details: `Uploaded file: ${req.file.originalname} to task #${req.params.taskId}`
        });

        res.status(201).json(file);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const getTaskFiles = async (req, res) => {
    try {
        const files = await File.findAll({
            where: { taskId: req.params.taskId },
            include: [{ model: User, as: 'uploader', attributes: ['id', 'name'] }],
            order: [['createdAt', 'DESC']]
        });
        res.json(files);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    createTask,
    getAllTasks,
    updateTaskStatus,
    updateTaskChecklist,
    updateTaskPriority,
    getTaskById,
    getDailyTasks,
    getDailyReport,
    deleteTask,
    uploadTaskFile,
    getTaskFiles,
    updateTask
};
