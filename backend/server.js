const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./src/config/db');

const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Global Request Logger for Troubleshooting
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`[API] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
        if (res.statusCode === 403) {
            console.log(`[403-DEBUG] User: ${req.user?.id || 'Unknown'}, Role: ${req.user?.role || 'None'}, Path: ${req.path}`);
        }
    });
    next();
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads/tasks'))); // Fallback for old links without /tasks/ prefix
app.use('/uploads/profiles', express.static(path.join(__dirname, 'uploads/profiles')));
app.use('/uploads/training', express.static(path.join(__dirname, 'uploads/training')));

// Initialize Socket.IO logic
const { setupMeetingSocket } = require('./src/socket/meetingSocket');
const { setupPresenceSocket } = require('./src/socket/presenceSocket');
const { setupChatSocket } = require('./src/socket/chatSocket');
setupMeetingSocket(io);
setupPresenceSocket(io);
setupChatSocket(io);

const {
  User, Project, Task, TaskAssignee, TaskFollowup,
  Meeting, MeetingParticipant, Role, Permission,
  RolePermission, ActivityLog, SystemSetting,
  LoginHistory, Comment, Notification, File, TimeLog,
} = require('./src/models');

app.set('socketio', io);

// Database Connection Test & Sync
sequelize.authenticate()
    .then(() => {
        console.log('Database connected successfully');
        console.log('Synchronizing Models...');
        return sequelize.sync(); // Removed { alter: true } because repeated sync crashes on strict Foreign Key structures
    })
    .then(() => {
        console.log('Database synchronization complete.');
        
        // Reset all users to 'Offline' on startup
        // This ensures that only users with active socket connections show as 'Online'
        console.log('Resetting all users to Offline status...');
        return User.update({ status: 'Offline' }, { where: {} });
    })
    .then(() => {
        console.log('User status reset complete.');
    })
    .catch((err) => {
        console.error('CRITICAL: Database Synchronization Error!', err.message);
    });

// Basic Route for testing
app.get('/', (req, res) => {
    res.send('Task Management API is running. Sequelize ORM ready.');
});

// Main entry point test
app.get('/', (req, res) => {
  res.send('Task Management API Running');
});

// Import Routes
app.use('/api/test', require('./src/routes/testRoutes'));
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/users', require('./src/routes/userRoutes')); 
app.use('/api/projects', require('./src/routes/project.routes'));
app.use('/api/tasks', require('./src/routes/task.routes'));
app.use('/api/meetings', require('./src/routes/meeting.routes'));
app.use('/api/notifications', require('./src/routes/notifications'));
app.use('/api/activities', require('./src/routes/activity.routes'));
app.use('/api/admin', require('./src/routes/adminRoutes'));
app.use('/api/manager', require('./src/routes/managerRoutes'));
app.use('/api/employee', require('./src/routes/employee.routes'));
app.use('/api/chat', require('./src/routes/chat.routes'));
app.use('/api/training', require('./src/routes/training.routes'));

// Start Background Jobs
const { startMeetingReminderJob } = require('./src/utils/scheduler');
startMeetingReminderJob();

server.listen(PORT, () => {
  console.log(`Server (with Socket.IO) running on port ${PORT}`);
});
