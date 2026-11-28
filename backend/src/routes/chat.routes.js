const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/users', authMiddleware, chatController.getChatUsers);
router.get('/recent', authMiddleware, chatController.getRecentChats);
router.get('/history/:otherUserId', authMiddleware, chatController.getChatHistory);
router.post('/upload', authMiddleware, upload.single('file'), chatController.uploadChatFile);
router.post('/bulk-delete', authMiddleware, chatController.bulkDeleteMessages);
router.put('/:messageId', authMiddleware, chatController.editMessage);
router.delete('/:messageId', authMiddleware, chatController.deleteMessage);
router.post('/:messageId/react', authMiddleware, chatController.reactToMessage);
router.delete('/history/:otherUserId', authMiddleware, chatController.deleteChatHistory);
router.post('/mute/:otherUserId', authMiddleware, chatController.toggleMuteUser);
router.put('/read/:senderId', authMiddleware, chatController.markMessagesAsRead);

module.exports = router;
