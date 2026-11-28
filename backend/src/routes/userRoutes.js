const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const profileUpload = require('../middleware/profileUpload');

// Any authenticated user can manage their personal profile
router.get('/profile', authMiddleware, userController.getUserProfile);
router.put('/profile', authMiddleware, userController.updateUserProfile);
router.put('/profile-photo', authMiddleware, profileUpload.single('profilePhoto'), userController.updateProfilePhoto);

// Define API Routes mapping to Controller methods
router.post('/', authMiddleware, authorizeRoles('Admin'), userController.createUser);

// Allowed for all authenticated users (to pick assignees)
router.get('/', authMiddleware, userController.getAllUsers);

// Status management
router.put('/status', authMiddleware, userController.updateUserStatus);

router.delete('/:id', authMiddleware, authorizeRoles('Admin'), userController.deleteUser);

module.exports = router;
