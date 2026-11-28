const express = require('express');
const router = express.Router();
const projectController = require('../controllers/project.controller');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const upload = require('../middleware/uploadMiddleware');

// Protect API Routes using JWT Interceptors
router.post('/', authMiddleware, projectController.createProject);
router.get('/', authMiddleware, projectController.getAllProjects);
router.get('/:id', authMiddleware, projectController.getProjectById);
router.put('/:id', authMiddleware, authorizeRoles('Admin', 'Manager', 'Executive', 'Employee'), projectController.updateProject);
router.delete('/:id', authMiddleware, authorizeRoles('Admin'), projectController.deleteProject);

// Project File Management
router.get('/:projectId/files', authMiddleware, projectController.getProjectFiles);
router.post('/:projectId/upload', authMiddleware, upload.single('file'), projectController.uploadProjectFile);

module.exports = router;
