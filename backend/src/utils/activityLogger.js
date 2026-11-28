const { ActivityLog } = require('../models');

/**
 * Log a user activity to the database
 * @param {number} userId - ID of the user performing the action
 * @param {string} action - Action type (e.g. 'TASK_CREATED')
 * @param {string} details - Human-readable description
 * @param {number} [targetId] - Optional ID of the related object
 * @param {string} [targetType] - Optional type of the related object
 */
const logActivity = async (userId, action, details, targetId = null, targetType = null) => {
    try {
        await ActivityLog.create({
            userId,
            action,
            details,
            targetId,
            targetType
        });
        console.log(`[ActivityLog] ${action}: ${details}`);
    } catch (error) {
        console.error('[ActivityLog] Error:', error);
    }
};

module.exports = { logActivity };
