const { User, Presence, Meeting } = require('../models');
const { Op } = require('sequelize');

/**
 * Priority Status Calculation (Microsoft Teams Styled)
 * 1. Manual Status Override (Always wins if set, unless set to 'Online')
 * 2. Automated States (Only if manualStatus is Online or null):
 *    - Presenting
 *    - In a Call
 *    - Meeting (Scheduled/Active)
 *    - Away (Inactivity/Idle)
 *    - Online (Default active)
 */
const resolveStatus = (state) => {
    // 1. Manual Status Override
    // Logic: If manualStatus exists and is NOT 'Online', it ALWAYS takes priority.
    if (state.manualStatus && state.manualStatus !== 'Online' && state.manualStatus !== 'Offline') {
        return state.manualStatus;
    }

    // 2. Automated States (Allowed if manualStatus is 'Online' or null)
    if (state.isPresenting) return 'Presenting';
    if (state.isInCall) return 'In a Call';
    if (state.isInMeeting || state.isScheduledMeeting) return 'Meeting';
    
    // 3. System States
    if (state.isAway) return 'Away';
    
    // 4. Default
    return 'Online';
};

const PresenceController = {
    /**
     * Check calendar for scheduled meetings with 2-minute buffer
     */
    checkCalendarMeetings: async (userId) => {
        const now = new Date();
        const bufferTime = new Date(now.getTime() + 2 * 60 * 1000); // 2m buffer
        
        const today = now.toISOString().split('T')[0];
        const currentTime = now.toTimeString().split(' ')[0];
        const bufferedTimeStr = bufferTime.toTimeString().split(' ')[0];

        try {
            const meeting = await Meeting.findOne({
                where: {
                    date: today,
                    [Op.or]: [
                        {
                            startTime: { [Op.lte]: bufferedTimeStr },
                            endTime: { [Op.gte]: currentTime },
                            status: { [Op.in]: ['Scheduled', 'In Progress'] }
                        },
                        { status: 'In Progress' }
                    ],
                    [Op.and]: [
                        {
                            [Op.or]: [
                                { organizerId: userId },
                                { '$participants.id$': userId }
                            ]
                        }
                    ]
                },
                include: [{ model: User, as: 'participants', attributes: ['id'], required: false }],
                subQuery: false
            });
            return !!meeting;
        } catch (err) {
            console.error('Calendar Check Error:', err);
            return false;
        }
    },

    /**
     * Reset/Sync calendar on-demand
     */
    syncUserCalendar: async (userId) => {
        const inMeeting = await PresenceController.checkCalendarMeetings(userId);
        const presence = await PresenceController.getOrCreatePresence(userId);
        
        if (presence.isScheduledMeeting !== inMeeting) {
            presence.isScheduledMeeting = inMeeting;
            const newStatus = resolveStatus(presence);
            presence.status = newStatus;
            await presence.save();
            
            // Sync to User table
            await User.update(
                { status: newStatus, lastSeen: new Date() }, 
                { where: { id: userId } }
            );

            return { presence, changed: true };
        }
        return { presence, changed: false };
    },

    /**
     * Get or Create Presence for a user
     */
    getOrCreatePresence: async (userId) => {
        let presence = await Presence.findOne({ where: { userId } });
        if (!presence) {
            presence = await Presence.create({ userId });
        }
        return presence;
    },

    /**
     * Update user state (used by manual updates)
     */
    updateUserState: async (userId, updateData) => {
        const presence = await PresenceController.getOrCreatePresence(userId);
        
        if (updateData.manualStatus) presence.manualStatus = updateData.manualStatus;
        if (updateData.isAway !== undefined) presence.isAway = updateData.isAway;
        if (updateData.isInMeeting !== undefined) presence.isInMeeting = updateData.isInMeeting;
        
        presence.lastActive = new Date();
        const finalStatus = resolveStatus(presence);
        presence.status = finalStatus;
        
        await presence.save();
        
        // Sync to User table
        await User.update(
            { status: finalStatus, lastSeen: new Date() }, 
            { where: { id: userId } }
        );

        return presence;
    }
};

module.exports = { PresenceController, resolveStatus };
