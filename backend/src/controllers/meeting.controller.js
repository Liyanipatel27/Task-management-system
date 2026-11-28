const { Meeting, User, MeetingParticipant, Task, Project } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/db');
const { logActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');

/**
 * Helper: Check for overlaps across all participants
 * Returns array of user IDs that have a conflict
 */
const checkConflicts = async (date, startTime, endTime, participantIds, excludeMeetingId = null) => {
    const conflicts = await MeetingParticipant.findAll({
        where: {
            userId: { [Op.in]: participantIds },
            status: { [Op.ne]: 'Rejected' }
        },
        include: [
            {
                model: Meeting,
                as: 'meeting',
                where: {
                    [Op.and]: [
                        { id: { [Op.ne]: excludeMeetingId } },
                        { date },
                        {
                            [Op.or]: [
                                {
                                    startTime: { [Op.lt]: endTime },
                                    endTime: { [Op.gt]: startTime }
                                }
                            ]
                        }
                    ]
                }
            },
            {
                model: User,
                as: 'user',
                attributes: ['id', 'name']
            }
        ]
    });

    const busyMap = new Map();
    conflicts.forEach(c => {
        if (!busyMap.has(c.userId)) {
            busyMap.set(c.userId, {
                userId: c.userId,
                userName: c.user?.name || 'Unknown User',
                meetingTitle: c.meeting.title,
                startTime: c.meeting.startTime,
                endTime: c.meeting.endTime
            });
        }
    });
    
    return Array.from(busyMap.values());
};

// POST /api/meetings
const createMeeting = async (req, res) => {
    try {
        const { title, date, startTime, endTime, participants, externalLink, taskId, projectId } = req.body;
        const organizerId = req.user.userId || req.user.id;

        if (!title || !date || !startTime || !endTime) {
            return res.status(400).json({ error: 'Missing required meeting fields' });
        }

        // 1. Conflict Detection (Exclude organizer)
        const busyUsersData = await checkConflicts(date, startTime, endTime, participants.filter(id => id !== organizerId));
        
        if (busyUsersData.length > 0 && !req.query.force) {
            return res.status(409).json({ 
                error: 'Scheduling conflict detected', 
                conflicts: busyUsersData 
            });
        }

        // 2. Create Meeting
        const meeting = await Meeting.create({ 
            title, 
            date, 
            startTime, 
            endTime, 
            organizerId, 
            externalLink,
            taskId: taskId || null,
            projectId: projectId || null
        });

        // 3. Add Participants (Including the organizer as 'Accepted')
        const participantIds = [...new Set([...(participants || []), organizerId])];
        const participantData = participantIds.map(uId => ({
            meetingId: meeting.id,
            userId: uId,
            status: uId === organizerId ? 'Accepted' : 'Pending'
        }));
        await MeetingParticipant.bulkCreate(participantData);

        // 4. Send Emails (Using existing mailer)
        const { getMeetingInvitationTemplate, sendEmail } = require('../utils/mailer');
        const io = req.app.get('socketio');

        User.findAll({ where: { id: participantIds } }).then(users => {
            users.forEach(u => {
                if (u.id !== organizerId) {
                    if (u.email) {
                        const html = getMeetingInvitationTemplate(u.name, title, date, startTime, meeting.id);
                        sendEmail(u.email, `Meeting Invitation: ${title}`, html);
                    }
                    createNotification(io, {
                        userId: u.id,
                        type: 'MEETING_INVITATION',
                        title: 'New Meeting Invitation',
                        message: `You have been invited to a meeting: ${title} on ${date}`,
                        targetId: meeting.id
                    }).catch(err => console.error('DB Notification Error:', err));
                }
            });
        }).catch(e => console.error('Meeting Notification Error:', e));

        // --- Log Activity (Meeting Scheduled) ---
        await logActivity(organizerId, 'MEETING_SCHEDULED', `${req.user.name} scheduled a new meeting: "${title}" on ${date}`, meeting.id, 'Meeting');

        res.status(201).json({ message: 'Meeting scheduled successfully', meeting });
    } catch (error) {
        console.error('Meeting Creation Error:', error);
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// GET /api/meetings/:id
const getMeetingById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId || req.user.id;
        const userRole = req.user.role;

        const meeting = await Meeting.findByPk(id, {
            include: [
                { model: User, as: 'organizer', attributes: ['id', 'name'] },
                { 
                    model: User, 
                    as: 'participants', 
                    attributes: ['id', 'name', 'email'],
                    through: { attributes: ['status'] }
                },
                { model: Task, as: 'task', attributes: ['id', 'title'] },
                { model: Project, as: 'project', attributes: ['id', 'name'] }
            ]
        });

        if (!meeting) return res.status(404).json({ error: 'Meeting not found' });

        // Access Control: Only participants or the organizer can view details
        const isParticipant = meeting.participants.some(p => p.id === userId);
        const isOrganizer = meeting.organizerId === userId;
        
        if (!isParticipant && !isOrganizer) {
            return res.status(403).json({ error: 'Access denied. You are not a participant of this meeting.' });
        }

        res.status(200).json(meeting);
    } catch (error) {
        console.error('Meeting Fetch Error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/meetings
const getAllMeetings = async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        const userRole = req.user.role;

        // Enforcement: Only show meetings the user is part of (organizer or participant)
        const whereClause = {
            [Op.or]: [
                { organizerId: userId },
                { '$participants.id$': userId }
            ]
        };
        // Removed bypass for Admin/Manager as requested by user

        const meetings = await Meeting.findAll({
            where: whereClause,
            include: [
                { model: User, as: 'organizer', attributes: ['id', 'name'] },
                { 
                    model: User, 
                    as: 'participants', 
                    attributes: ['id', 'name', 'email'],
                    through: { attributes: ['status'] }
                },
                { model: Task, as: 'task', attributes: ['id', 'title'] },
                { model: Project, as: 'project', attributes: ['id', 'name'] }
            ],
            // Required for the $participants.id$ filter to work correctly with belongToMany
            subQuery: false 
        });
        const plainMeetings = meetings.map(m => m.get({ plain: true }));
        res.status(200).json(plainMeetings);
    } catch (error) {
        console.error('Meetings Fetch Error:', error);
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// POST /api/meetings/:id/respond
const respondToMeeting = async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;
        const userId = req.user.userId || req.user.id; // Support both naming conventions

        console.log('--- Meeting Respond Debug ---');
        console.log('Meeting ID (from params):', id);
        console.log('Full User Object from token:', req.user);
        console.log('Extracted User ID:', userId);
        console.log('Requested Status:', status);

        if (!['Accepted', 'Rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid response status' });
        }

        const participant = await MeetingParticipant.findOne({
            where: { meetingId: id, userId }
        });

        if (!participant) {
            console.error('Participant NOT in meeting:', { meetingId: id, userId });
            return res.status(403).json({ error: 'You are not invited to this meeting' });
        }

        participant.status = status;
        await participant.save();

        // 5. Send Notification to Organizer if Accepted
        let meeting = null; // Declare meeting here to be accessible for logging
        if (status === 'Accepted') {
            meeting = await Meeting.findByPk(id, {
                include: [{ model: User, as: 'organizer', attributes: ['id', 'name', 'email'] }]
            });
            const participantUser = await User.findByPk(userId);
            
            if (meeting && meeting.organizer && meeting.organizer.email) {
                const { sendEmail, getMeetingAcceptedTemplate } = require('../utils/mailer');
                const html = getMeetingAcceptedTemplate(
                    meeting.organizer.name, 
                    participantUser.name, 
                    meeting.title
                );
                sendEmail(meeting.organizer.email, `Accepted: ${meeting.title}`, html);
            }
        } else { // If rejected, still fetch meeting for logging purposes
            meeting = await Meeting.findByPk(id);
        }

        // --- Log Activity (Meeting Response) ---
        await logActivity(userId, 'MEETING_RESPONSE', `${req.user.name} responded "${status}" to meeting: "${meeting?.title || id}"`, id, 'Meeting');

        console.log('SUCCESS: Meeting status updated to:', status);
        res.status(200).json({ message: `Meeting ${status.toLowerCase()} successfully` });
    } catch (error) {
        console.error('Respond Error:', error);
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// Helper to check if meeting is past
const isPastMeeting = (meeting) => {
    const now = new Date();
    const meetingDate = new Date(meeting.date);
    const [hours, minutes] = meeting.endTime.split(':');
    meetingDate.setHours(parseInt(hours), parseInt(minutes), 0);
    return now > meetingDate;
};

// GET /api/meetings/participants (Detailed stats)
const getMeetingParticipants = async (req, res) => {
    try {
        const participantEntries = await MeetingParticipant.findAll({
            where: { meetingId: req.params.id },
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }]
        });
        res.status(200).json(participantEntries);
    } catch (error) {
        console.error('Fetch Participants Error:', error);
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// GET /api/meetings/availability
const checkAvailability = async (req, res) => {
    try {
        const { date, startTime, endTime, participantIds, excludeId } = req.query;
        if (!participantIds) return res.status(200).json({ busyUserIds: [] });
        
        const ids = participantIds.split(',').map(Number);
        
        // If requester is in the list, they are the organizer/creator, so we can ignore their conflicts
        const requesterId = req.user.userId || req.user.id;
        const filteredIds = ids.filter(id => id !== requesterId);
        
        const busyUsers = await checkConflicts(date, startTime, endTime, filteredIds, excludeId || null);
        res.status(200).json({ busyUsers });
    } catch (error) {
        console.error('Availability Error:', error);
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// PUT /api/meetings/:id/reschedule
const rescheduleMeeting = async (req, res) => {
    try {
        const { title, date, startTime, endTime, participants, externalLink, taskId, projectId } = req.body;
        const { id } = req.params;

        if (!date || !startTime || !endTime) {
            return res.status(400).json({ error: 'Missing required reschedule fields (date, startTime, endTime)' });
        }

        const meeting = await Meeting.findByPk(id, {
            include: [{ model: User, as: 'participants', attributes: ['id', 'email', 'name'] }]
        });

        if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
        
        const currentUserId = req.user.userId || req.user.id;
        // Only organizer can reschedule
        if (meeting.organizerId !== currentUserId) {
            return res.status(403).json({ error: 'Only the organizer can reschedule this meeting' });
        }

        // Use the new participant list (or fallback to old one)
        const newParticipantIds = participants || meeting.participants.map(p => p.id);
        const filteredParticipantIds = newParticipantIds.filter(pid => pid !== meeting.organizerId);
        const busyUsersData = await checkConflicts(date, startTime, endTime, filteredParticipantIds, id);
        

        if (busyUsersData.length > 0 && !req.query.force) {
            return res.status(409).json({ 
                error: 'Update conflict detected', 
                conflicts: busyUsersData 
            });
        }

        // Update core fields
        if (title) meeting.title = title;
        meeting.date = date;
        meeting.startTime = startTime;
        meeting.endTime = endTime;
        if (externalLink !== undefined) meeting.externalLink = externalLink;
        if (taskId !== undefined) meeting.taskId = taskId || null;
        if (projectId !== undefined) meeting.projectId = projectId || null;
        
        await meeting.save();

        // Update Participants if provided
        if (participants) {
            // Include organizer in the new list as well
            const finalParticipantIds = [...new Set([...participants, meeting.organizerId])];
            
            // Cleanup old participants
            await MeetingParticipant.destroy({ where: { meetingId: id } });
            
            // Bulk create new ones
            const participantData = finalParticipantIds.map(uId => ({
                meetingId: id,
                userId: uId,
                status: uId === meeting.organizerId ? 'Accepted' : 'Pending'
            }));
            await MeetingParticipant.bulkCreate(participantData);
        }

        // Notify participants of the change
        const { sendEmail, getMeetingScheduledTemplate } = require('../utils/mailer');
        const finalNotificationIds = participants || meeting.participants.map(p => p.id);
        const updatedParticipants = await User.findAll({ where: { id: { [Op.in]: finalNotificationIds } } });
        
        updatedParticipants.forEach(user => {
            if (user.id !== currentUserId && user.email) {
                const html = getMeetingScheduledTemplate(user.name, `UPDATED: ${meeting.title}`, date, startTime, meeting.id);
                sendEmail(user.email, `Meeting Updated: ${meeting.title}`, html);
            }
        });

        res.status(200).json({ message: 'Meeting updated successfully', meeting });
    } catch (error) {
        console.error('Reschedule Error:', error);
        res.status(500).json({ error: 'Server Error', details: error.message });
    }
};

// DELETE /api/meetings/:id
const deleteMeeting = async (req, res) => {
    try {
        const { id } = req.params;
        const meeting = await Meeting.findByPk(id);

        if (!meeting) return res.status(404).json({ error: 'Meeting not found' });

        // Only organizer can delete
        if (meeting.organizerId !== req.user.userId) {
            return res.status(403).json({ error: 'Only the organizer can delete this meeting' });
        }

        // Cleanup participants first (Junction table)
        await MeetingParticipant.destroy({ where: { meetingId: id } });
        
        // Delete the meeting
        await meeting.destroy();

        res.status(200).json({ message: 'Meeting cancelled and deleted successfully' });
    } catch (error) {
        console.error('Delete Error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/meetings/public/:id
const getPublicMeetingById = async (req, res) => {
    try {
        const { id } = req.params;
        const meeting = await Meeting.findByPk(id, {
            attributes: ['id', 'title', 'date', 'startTime', 'endTime']
        });

        if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
        
        if (isPastMeeting(meeting)) {
            return res.status(403).json({ error: 'This meeting link has expired.' });
        }

        res.status(200).json(meeting);
    } catch (error) {
        console.error('Public Meeting Fetch Error:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

module.exports = {
    createMeeting,
    getAllMeetings,
    getMeetingById,
    respondToMeeting,
    getMeetingParticipants,
    checkAvailability,
    rescheduleMeeting,
    checkConflicts,
    deleteMeeting,
    getPublicMeetingById
};
