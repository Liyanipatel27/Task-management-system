const express = require('express');
const router = express.Router();
const managerController = require('../controllers/managerController');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizePermissions } = require('../middleware/roleMiddleware');
const { logActivity } = require('../middleware/activityLogger');

// All routes require authentication and manager-level permissions
router.use(authMiddleware);

// Project Management
router.get('/projects', authorizePermissions('projects:manage'), managerController.getManagerProjects);
router.post('/projects', authorizePermissions('projects:manage'), logActivity('CREATE', 'PROJECT'), managerController.createManagerProject);
router.put('/projects/:id', authorizePermissions('projects:manage'), logActivity('UPDATE', 'PROJECT'), managerController.updateManagerProject);
router.delete('/projects/:id', authorizePermissions('projects:manage'), logActivity('DELETE', 'PROJECT'), managerController.deleteManagerProject);

// Team Management
router.get('/team', authorizePermissions('projects:manage'), managerController.getManagerTeam);

// Task Management
router.get('/tasks', authorizePermissions('tasks:manage'), managerController.getManagerTasks);
router.post('/tasks', authorizePermissions('tasks:manage'), logActivity('CREATE', 'TASK'), managerController.createManagerTask);
router.put('/tasks/:id', authorizePermissions('tasks:manage'), logActivity('UPDATE', 'TASK'), managerController.updateManagerTask);
router.delete('/tasks/:id', authorizePermissions('tasks:manage'), logActivity('DELETE', 'TASK'), managerController.deleteManagerTask);
router.post('/tasks/:taskId/comments', authorizePermissions('tasks:manage'), logActivity('COMMENT', 'TASK'), managerController.addTaskComment);
router.post('/tasks/:id/approve', authorizePermissions('tasks:manage'), logActivity('APPROVE', 'TASK'), managerController.approveTask);
router.post('/tasks/:id/reject', authorizePermissions('tasks:manage'), logActivity('REJECT', 'TASK'), managerController.rejectTask);

// Meeting Management
router.get('/meetings', authorizePermissions('meetings:schedule'), managerController.getManagerMeetings);
router.post('/meetings', authorizePermissions('meetings:schedule'), logActivity('CREATE', 'MEETING'), managerController.createManagerMeeting);
router.put('/meetings/:id', authorizePermissions('meetings:schedule'), logActivity('UPDATE', 'MEETING'), managerController.updateManagerMeeting);
router.get('/meetings/:id/attendance', authorizePermissions('meetings:schedule'), managerController.getMeetingAttendance);

// Analytics & Reports
router.get('/performance', authorizePermissions('reports:view'), managerController.getManagerPerformance);
router.get('/analytics', authorizePermissions('reports:view'), managerController.getManagerAnalytics);
router.get('/calendar', authorizePermissions('projects:manage'), managerController.getCalendarEvents);

module.exports = router;
