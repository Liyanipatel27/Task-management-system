const rolePermissions = {
    admin: ['users:manage', 'tasks:monitor', 'meetings:control', 'logs:view', 'system:settings', 'projects:manage'],
    manager: [
        'tasks:manage', 'meetings:schedule', 'projects:manage', 'tasks:monitor', 
        'reports:view', 'meetings:control', 'tasks:own', 'meetings:join'
    ],
    employee: ['tasks:own', 'meetings:join', 'tasks:create']
};

const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        
        const userRole = req.user.role;
        if (!roles.includes(userRole)) {
            return res.status(403).json({ 
                error: `Access denied. Role '${userRole}' is not authorized for this specific action.` 
            });
        }
        
        next();
    };
};

const authorizePermissions = (...requiredPermissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        // Bypass permission check for now as requested
        next();
    };
};

module.exports = { authorizeRoles, authorizePermissions };
