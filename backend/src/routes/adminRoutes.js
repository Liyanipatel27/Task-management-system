const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizePermissions } = require('../middleware/roleMiddleware');
const { logActivity } = require('../middleware/activityLogger');

// All routes here require authentication and 'users:manage' or similar admin permissions
router.use(authMiddleware);

// User Management
router.get('/users', authorizePermissions('users:manage'), adminController.getAllUsersAdmin);
router.post('/users', authorizePermissions('users:manage'), logActivity('CREATE', 'USER'), adminController.createUserAdmin);
router.put('/users/:id', authorizePermissions('users:manage'), logActivity('UPDATE', 'USER'), adminController.updateUserAdmin);
router.delete('/users/:id', authorizePermissions('users:manage'), logActivity('DELETE', 'USER'), adminController.deleteUserAdmin);
router.put('/users/:id/reset-password', authorizePermissions('users:manage'), logActivity('RESET_PASSWORD', 'USER'), adminController.resetPasswordAdmin);
router.get('/users/:id/training', authorizePermissions('users:manage'), adminController.getUserTrainingStatsAdmin);

// Monitoring
router.get('/projects', authorizePermissions('tasks:monitor'), adminController.getAllProjectsAdmin);
router.get('/tasks', authorizePermissions('tasks:monitor'), adminController.getAllTasksAdmin);
router.put('/tasks/:id/status', authorizePermissions('tasks:monitor'), logActivity('FORCE_UPDATE_STATUS', 'TASK'), adminController.updateTaskStatusAdmin);
router.get('/meetings', authorizePermissions('meetings:control'), adminController.getAllMeetingsAdmin);
router.delete('/meetings/:id', authorizePermissions('meetings:control'), logActivity('CANCEL', 'MEETING'), adminController.cancelMeetingAdmin);
router.get('/logs', authorizePermissions('logs:view'), adminController.getActivityLogsAdmin);
router.get('/security/login-history', authorizePermissions('logs:view'), adminController.getLoginHistoryAdmin);
router.post('/security/force-logout/:id', authorizePermissions('users:manage'), logActivity('FORCE_LOGOUT', 'USER'), adminController.forceLogoutAdmin);
router.post('/security/force-logout-all', authorizePermissions('users:manage'), logActivity('FORCE_LOGOUT_ALL', 'SYSTEM'), adminController.forceLogoutAllAdmin);

// Dashboard / Analytics
router.get('/stats', authorizePermissions('logs:view'), adminController.getSystemStats);
router.get('/export-stats', authorizePermissions('logs:view'), adminController.exportStatsAdmin);
router.get('/settings', authorizePermissions('users:manage'), adminController.getSystemSettingsAdmin);
router.put('/settings', authorizePermissions('users:manage'), logActivity('UPDATE', 'SYSTEM_SETTING'), adminController.updateSystemSettingAdmin);

// Notification Management
router.post('/broadcast', authorizePermissions('notifications:manage'), logActivity('BROADCAST', 'NOTIFICATION'), adminController.broadcastMessageAdmin);

// RBAC Management
router.get('/roles', authorizePermissions('users:manage'), adminController.getAllRolesAdmin);
router.post('/roles', authorizePermissions('users:manage'), logActivity('CREATE', 'ROLE'), adminController.createRoleAdmin);
router.put('/roles/:id', authorizePermissions('users:manage'), logActivity('UPDATE', 'ROLE'), adminController.updateRoleAdmin);
router.delete('/roles/:id', authorizePermissions('users:manage'), logActivity('DELETE', 'ROLE'), adminController.deleteRoleAdmin);
router.get('/permissions', authorizePermissions('users:manage'), adminController.getAllPermissionsAdmin);

module.exports = router;
