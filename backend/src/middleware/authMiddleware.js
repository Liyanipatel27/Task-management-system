const jwt = require('jsonwebtoken');
const { User } = require('../models');

const authMiddleware = async (req, res, next) => {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey123');
        
        // Find user to check if blocked or forced logout
        const user = await User.findByPk(decoded.userId || decoded.id);
        
        if (!user) {
            return res.status(401).json({ error: 'User no longer exists.' });
        }

        if (!user.isActive) {
            return res.status(403).json({ error: 'Your account has been deactivated. Please contact admin.' });
        }

        // Check if token was issued BEFORE last logout
        if (user.lastLogoutAt && decoded.iat * 1000 < new Date(user.lastLogoutAt).getTime()) {
            return res.status(401).json({ error: 'Session expired. Please log in again.' });
        }

        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
};

module.exports = authMiddleware;
