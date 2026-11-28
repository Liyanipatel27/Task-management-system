const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activity.controller');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', authMiddleware, authorizeRoles('Admin', 'Manager', 'Executive', 'Employee'), activityController.getAllActivities);
router.get('/:type/:id', authMiddleware, authorizeRoles('Admin', 'Manager', 'Executive', 'Employee'), activityController.getActivityLogsByTarget);

module.exports = router;
