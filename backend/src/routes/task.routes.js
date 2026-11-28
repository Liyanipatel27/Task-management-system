const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const commentController = require('../controllers/comment.controller');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

// All roles can create tasks in this system architecture
router.post('/', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.createTask);
router.put('/:id', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.updateTaskStatus);
router.patch('/:id/checklist', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.updateTaskChecklist);
router.patch('/:id/details', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.updateTask);
router.patch('/:id/priority', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.updateTaskPriority);

// Daily Planner Routes
router.get('/daily', authMiddleware, taskController.getDailyTasks);
router.get('/daily/report', authMiddleware, authorizeRoles('Admin', 'Manager'), taskController.getDailyReport);

// Employees (and above) can view tasks natively safely
router.get('/', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.getAllTasks);
router.get('/:id', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.getTaskById);
router.delete('/:id', authMiddleware, authorizeRoles('Admin', 'Manager', 'Employee', 'Executive'), taskController.deleteTask);

// Comment networking mapped exactly to parameters requested
router.get('/:id/comments', authMiddleware, commentController.getCommentsByTask);
router.post('/:id/comments', authMiddleware, commentController.addCommentToTask);

router.get('/:taskId/files', authMiddleware, taskController.getTaskFiles);
router.post('/:taskId/upload', authMiddleware, upload.single('file'), taskController.uploadTaskFile);

module.exports = router;
