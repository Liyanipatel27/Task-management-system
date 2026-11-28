const express = require('express');
const router = express.Router();
const meetingController = require('../controllers/meeting.controller');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/public/:id', meetingController.getPublicMeetingById);
router.get('/availability', authMiddleware, meetingController.checkAvailability);
router.post('/', authMiddleware, meetingController.createMeeting);
router.get('/', authMiddleware, meetingController.getAllMeetings);
router.get('/:id', authMiddleware, meetingController.getMeetingById);
router.post('/:id/respond', authMiddleware, meetingController.respondToMeeting);
router.get('/:id/participants', authMiddleware, meetingController.getMeetingParticipants);
router.put('/:id/reschedule', authMiddleware, meetingController.rescheduleMeeting);
router.delete('/:id', authMiddleware, meetingController.deleteMeeting);

module.exports = router;
