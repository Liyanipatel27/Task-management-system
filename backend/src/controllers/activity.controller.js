const { ActivityLog, User } = require('../models');

// GET /api/activities
const getAllActivities = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 100;
        const offset = (page - 1) * limit;

        const { count, rows } = await ActivityLog.findAndCountAll({
            include: [{ 
                model: User, 
                as: 'user', 
                attributes: ['id', 'name', 'email', 'role'] 
            }],
            order: [['createdAt', 'DESC']],
            limit: limit,
            offset: offset
        });

        res.status(200).json({
            success: true,
            count: count,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            data: rows
        });
    } catch (error) {
        console.error('🔥 Activity Error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Server Error', 
            message: 'Failed to retrieve activities history.'
        });
    }
};

// GET /api/activities/:type/:id
const getActivityLogsByTarget = async (req, res) => {
    try {
        const { type, id } = req.params;
        const activities = await ActivityLog.findAll({
            where: { targetType: type, targetId: id },
            include: [{ 
                model: User, 
                as: 'user', 
                attributes: ['id', 'name', 'email', 'role'] 
            }],
            order: [['createdAt', 'DESC']]
        });
        res.status(200).json(activities);
    } catch (error) {
        console.error('Target Activity Retrieval Error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

module.exports = { getAllActivities, getActivityLogsByTarget };
