const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD
    }
});

const sendEmail = async (to, subject, htmlContent) => {
    try {
        const mailOptions = {
            from: `"TMS Task Management" <${process.env.SMTP_EMAIL}>`,
            to,
            subject,
            html: htmlContent
        };
        const info = await transporter.sendMail(mailOptions);
        console.log('Email broadcasted:', info.messageId);
        return info;
    } catch (error) {
        console.error('SMTP Error:', error);
    }
};

const getTaskAssignedTemplate = (userName, taskTitle, dueDate) => {
    return `
        <div style="font-family: sans-serif; color: #334155; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="color: #4f46e5;">New Task assigned</h2>
            <p>Hello <strong>${userName}</strong>,</p>
            <p>You have been assigned: <strong>${taskTitle}</strong></p>
            <p>Due Date: ${dueDate || 'Not set'}</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/tasks" style="display: inline-block; padding: 10px 20px; bg: #4f46e5; color: white; text-decoration: none; border-radius: 6px; margin-top: 10px;">View Task</a>
        </div>
    `;
};

const getMeetingScheduledTemplate = (userName, meetingTitle, date, time, meetingId) => {
    const joinUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/meetings/${meetingId}`;
    return `
        <div style="font-family: sans-serif; color: #334155; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="color: #10b981;">New Meeting Scheduled</h2>
            <p>Hello <strong>${userName}</strong>,</p>
            <p>Agenda: <strong>${meetingTitle}</strong></p>
            <p>Date: ${date}</p>
            <p>Time: ${time}</p>
            <div style="margin-top: 25px;">
                <a href="${joinUrl}" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">View & Respond (Accept/Reject)</a>
            </div>
            <p style="font-size: 12px; color: #94a3b8; margin-top: 20px;">Only after accepting can you join the live room.</p>
        </div>
    `;
};

const getMeetingReminderTemplate = (userName, meetingTitle, startTime, meetingId) => {
    const joinUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/meetings/${meetingId}`;
    return `
        <div style="font-family: sans-serif; color: #334155; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; border-left: 4px solid #f59e0b;">
            <h2 style="color: #f59e0b;">⏰ Meeting Reminder</h2>
            <p>Hello <strong>${userName}</strong>,</p>
            <p>The meeting "<strong>${meetingTitle}</strong>" is starting in <strong>10 minutes</strong> (${startTime}).</p>
            <div style="margin-top: 25px;">
                <a href="${joinUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Go to Meeting Room</a>
            </div>
        </div>
    `;
};

const getMeetingAcceptedTemplate = (organizerName, participantName, meetingTitle) => {
    return `
        <div style="font-family: sans-serif; color: #334155; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; border-left: 4px solid #10b981;">
            <h2 style="color: #10b981;">✅ Invitation Accepted</h2>
            <p>Hello <strong>${organizerName}</strong>,</p>
            <p><strong>${participantName}</strong> has accepted your invitation for the meeting: <strong>${meetingTitle}</strong>.</p>
            <p style="font-size: 12px; color: #94a3b8; margin-top: 20px;">The participant will be sent a reminder 10 minutes before the start time.</p>
        </div>
    `;
};

module.exports = {
    sendEmail,
    getTaskAssignedTemplate,
    getMeetingScheduledTemplate,
    getMeetingReminderTemplate,
    getMeetingAcceptedTemplate
};
