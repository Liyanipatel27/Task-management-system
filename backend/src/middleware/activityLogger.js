const { ActivityLog } = require('../models');

const logActivity = (action, targetType = null, targetId = null) => {
    return async (req, res, next) => {
        // We log after the response is sent or as a post-action
        const originalSend = res.send;
        
        res.send = function(data) {
            res.send = originalSend;
            
            // Only log successful actions or specific ones
            if (res.statusCode >= 200 && res.statusCode < 300) {
                ActivityLog.create({
                    userId: req.user?.userId || null,
                    action,
                    targetType,
                    targetId: targetId || req.params.id || null,
                    details: req.body,
                    ipAddress: req.ip || req.connection.remoteAddress
                }).catch(err => console.error('Failed to log activity:', err));
            }
            
            return res.send(data);
        };
        
        next();
    };
};

// Alternative: manual logging function
const createActivityLog = async (userId, action, targetType, targetId, details, ipAddress) => {
    try {
        await ActivityLog.create({
            userId,
            action,
            targetType,
            targetId,
            details,
            ipAddress
        });
    } catch (err) {
        console.error('Failed to create manual activity log:', err);
    }
};

module.exports = { logActivity, createActivityLog };
