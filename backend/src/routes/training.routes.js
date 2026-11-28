const express = require('express');
const router = express.Router();
const trainingController = require('../controllers/training.controller');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure training upload directory exists
const uploadDir = path.join(__dirname, '../../uploads/training');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
    }
});
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 500 * 1024 * 1024 } // 500MB max limit for videos
});

const isAdminOrManager = authorizeRoles('Admin', 'Manager');

// -- Admin/Manager Routes --
router.post('/modules', authMiddleware, isAdminOrManager, trainingController.createModule);
router.get('/modules', authMiddleware, trainingController.getModules); // All users can see modules
router.get('/modules/:id', authMiddleware, trainingController.getModuleDetails);
router.put('/modules/:id', authMiddleware, isAdminOrManager, trainingController.updateModule);
router.delete('/modules/:id', authMiddleware, isAdminOrManager, trainingController.deleteModule);

router.post('/materials', authMiddleware, isAdminOrManager, upload.single('file'), trainingController.uploadMaterial);
router.delete('/materials/:id', authMiddleware, isAdminOrManager, trainingController.deleteMaterial);

router.post('/quizzes', authMiddleware, isAdminOrManager, trainingController.createQuiz);
router.post('/questions', authMiddleware, isAdminOrManager, trainingController.addQuestion);
router.delete('/questions/:id', authMiddleware, isAdminOrManager, trainingController.deleteQuestion);

// -- Employee Routes --
router.get('/my-progress', authMiddleware, trainingController.getMyProgress);
router.post('/materials/:id/complete', authMiddleware, trainingController.markMaterialComplete);
router.get('/quizzes/:moduleId/attempt', authMiddleware, trainingController.getQuizAttempt);
router.post('/quizzes/:moduleId/submit', authMiddleware, trainingController.submitQuizAttempt);

module.exports = router;
