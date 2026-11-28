const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// All employee routes are protected by authMiddleware and restricted to 'Employee' role
router.use(authMiddleware);
router.use(authorizeRoles('Employee', 'Admin', 'Manager')); // Employees can access, Admin/Manager also for testing/support

router.get('/tasks', employeeController.getMyTasks);
router.patch('/tasks/:taskId/status', employeeController.updateTaskStatus);
router.post('/tasks/:taskId/comments', employeeController.addComment);
router.post('/tasks/:taskId/timer/start', employeeController.startTimeLog);
router.post('/tasks/:taskId/timer/stop', employeeController.stopTimeLog);
router.get('/stats', employeeController.getStats);

module.exports = router;
