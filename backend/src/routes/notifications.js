const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const pool = require('../config/db'); // This is actually sequelize instance
const Meeting = require('../models/Meeting');
const Task = require('../models/Task');
const User = require('../models/User');
const { Op } = require('sequelize');

// @route GET /api/notifications/summary
// @desc Get meeting and task summary for the user
router.get('/summary', auth, async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;

        // 1. Fetch upcoming meetings where user is a participant
        // We look for meetings that are today or in the future
        const meetings = await Meeting.findAll({
            include: [{
                model: User,
                as: 'participants',
                where: { id: userId },
                attributes: [] // We don't need participant details in the result, just the filter
            }],
            order: [['date', 'ASC'], ['startTime', 'ASC']]
        });

        // 2. Fetch non-completed tasks assigned to the user
        const tasks = await Task.findAll({
            where: {
                status: { [Op.ne]: 'Completed' }
            },
            include: [{
                model: User,
                as: 'assignees',
                where: { id: userId },
                attributes: []
            }],
            order: [['dueDate', 'ASC']]
        });

        res.json({
            meetings,
            tasks
        });
    } catch (err) {
        console.error('Notification Summary Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route GET /api/notifications
// @desc Get all notifications for the user
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;
        const notifications = await require('../models/Notification').findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            limit: 30
        });
        // Optional: Keep DB clean - delete notifications older than the latest 30
        const allNotifs = await require('../models/Notification').findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            attributes: ['id']
        });

        if (allNotifs.length > 30) {
            const idsToDelete = allNotifs.slice(30).map(n => n.id);
            await require('../models/Notification').destroy({
                where: { id: { [Op.in]: idsToDelete } }
            });
        }

        res.json(notifications);
    } catch (err) {
        console.error('Fetch Notifications Error:', err.message);
        res.status(500).send('Server Error');
    }
});

// @route PUT /api/notifications/:id/read
// @desc Mark a notification as read
router.put('/:id/read', auth, async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;
        const Notification = require('../models/Notification');
        await Notification.update({ isRead: true }, {
            where: { id: req.params.id, userId }
        });
        res.json({ msg: 'Notification marked as read' });
    } catch (err) {
        console.error('Mark as read Error:', err.message);
        res.status(500).send('Server Error');
    }
});

// @route DELETE /api/notifications/:id
// @desc Delete a notification
router.delete('/:id', auth, async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId;
        const Notification = require('../models/Notification');
        await Notification.destroy({
            where: { id: req.params.id, userId }
        });
        res.json({ msg: 'Notification deleted' });
    } catch (err) {
        console.error('Delete notification Error:', err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;

