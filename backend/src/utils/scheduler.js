const Meeting = require('../models/Meeting');
const User = require('../models/User');
const MeetingParticipant = require('../models/MeetingParticipant');
const { sendEmail, getMeetingReminderTemplate } = require('./mailer');
const { Op } = require('sequelize');

/**
 * Scan for meetings starting in ~10 minutes
 */
const startMeetingReminderJob = () => {
    console.log('Meeting Reminder Scheduler Initialized...');
    
    // Run every minute
    setInterval(async () => {
        try {
            const now = new Date();
            const tenMinutesLater = new Date(now.getTime() + 10 * 60 * 1000);
            
            // Format to HH:mm for DB comparison (Local Time)
            const startTimeThreshold = tenMinutesLater.toTimeString().split(' ')[0].substring(0, 5);
            
            // Get today's date in YYYY-MM-DD format (Local Time)
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const today = `${year}-${month}-${day}`;

            const upcomingMeetings = await Meeting.findAll({
                where: {
                    date: today,
                    startTime: { [Op.like]: `${startTimeThreshold}%` },
                    reminderSent: false
                },
                include: [{
                    model: User,
                    as: 'participants',
                    through: { where: { status: { [Op.ne]: 'Rejected' } } } // Remind all except those who rejected
                }]
            });

            for (const meeting of upcomingMeetings) {
                console.log(`Sending 10-min reminders for: ${meeting.title}`);
                
                for (const participant of meeting.participants) {
                    if (participant.email) {
                        const html = getMeetingReminderTemplate(
                            participant.name, 
                            meeting.title, 
                            meeting.startTime, 
                            meeting.id
                        );
                        await sendEmail(participant.email, `⏰ Reminder: ${meeting.title}`, html);
                    }
                }

                // Mark as sent
                meeting.reminderSent = true;
                await meeting.save();
            }
        } catch (error) {
            console.error('Reminder Job Error:', error);
        }
    }, 60000); // 60 seconds
};

module.exports = { startMeetingReminderJob };
