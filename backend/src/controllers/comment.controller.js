const { Comment, User, Task } = require('../models');
const { createNotification } = require('../utils/notificationService');

const getCommentsByTask = async (req, res) => {
    try {
        const { id } = req.params;
        const comments = await Comment.findAll({
            where: { taskId: id },
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'role'] }],
            order: [['createdAt', 'DESC']] // Most recent comments at the top
        });
        res.status(200).json(comments);
    } catch (error) {
        console.error('Error fetching comments:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

const addCommentToTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { text } = req.body;
        
        if (!text) return res.status(400).json({ error: 'Comment text is required' });

        const task = await Task.findByPk(id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const newComment = await Comment.create({ 
            text, 
            taskId: id, 
            userId: req.user.userId // Decode user from the protected JWT Middleware 
        });

        // Fast re-fetch locally to populate the relational User attributes for the UI to display instantly
        const commentWithUser = await Comment.findByPk(newComment.id, {
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'role'] }]
        });

        // Notifications (Async)
        const io = req.app.get('socketio');
        const commenterId = req.user.userId || req.user.id;
        if (task.userId !== commenterId) {
            createNotification(io, {
                userId: task.userId,
                type: 'INFO',
                title: 'New Comment on Task',
                message: `${commentWithUser.user.name} commented on "${task.title}"`,
                targetId: task.id
            }).catch(e => console.error('Comment Notification Error:', e));
        }

        res.status(201).json({ message: 'Comment appended successfully', comment: commentWithUser });
    } catch (error) {
        console.error('Error adding comment:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

module.exports = { getCommentsByTask, addCommentToTask };
