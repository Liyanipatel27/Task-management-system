const User = require('./User');
const Project = require('./Project');
const Task = require('./Task');
const TaskAssignee = require('./TaskAssignee');
const TaskFollowup = require('./TaskFollowup');
const Meeting = require('./Meeting');
const MeetingParticipant = require('./MeetingParticipant');
const Role = require('./Role');
const Permission = require('./Permission');
const RolePermission = require('./RolePermission');
const ActivityLog = require('./ActivityLog');
const SystemSetting = require('./SystemSetting');
const LoginHistory = require('./LoginHistory');
const Comment = require('./Comment');
const Notification = require('./Notification');
const File = require('./File');
const TimeLog = require('./TimeLog');
const ChatMessage = require('./ChatMessage');
const Presence = require('./Presence');
const TrainingModule = require('./TrainingModule');
const TrainingMaterial = require('./TrainingMaterial');
const TrainingQuiz = require('./TrainingQuiz');
const TrainingQuestion = require('./TrainingQuestion');
const TrainingProgress = require('./TrainingProgress');
const MaterialProgress = require('./MaterialProgress');

// ----------------- ASSOCIATIONS -----------------

// Presence Associations
User.hasOne(Presence, { foreignKey: 'userId', as: 'presence' });
Presence.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Task & User Associations
Task.belongsTo(User, { foreignKey: 'userId', as: 'creator' });
Task.belongsToMany(User, { through: TaskAssignee, foreignKey: 'taskId', as: 'assignees' });
Task.belongsToMany(User, { through: TaskFollowup, foreignKey: 'taskId', as: 'followups' });
User.belongsToMany(Task, { through: TaskAssignee, foreignKey: 'userId', as: 'assignedTasks' });
User.belongsToMany(Task, { through: TaskFollowup, foreignKey: 'userId', as: 'followedTasks' });

// Task & Project Associations
Task.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
Project.hasMany(Task, { foreignKey: 'projectId', as: 'tasks' });
Project.belongsTo(User, { foreignKey: 'managerId', as: 'manager' });

// Self-referencing Task (Sub-tasks)
Task.belongsTo(Task, { foreignKey: 'parentId', as: 'parentTask' });
Task.hasMany(Task, { foreignKey: 'parentId', as: 'subTasks' });
Task.belongsTo(Task, { foreignKey: 'dependencyId', as: 'dependsOn' });

// TimeLog Associations
Task.hasMany(TimeLog, { foreignKey: 'taskId', as: 'timeLogs' });
TimeLog.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });
TimeLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(TimeLog, { foreignKey: 'userId', as: 'timeLogs' });

// File Associations
Task.hasMany(File, { foreignKey: 'taskId', as: 'files' });
Project.hasMany(File, { foreignKey: 'projectId', as: 'files' });
File.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });
File.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
File.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });

// Comment Associations
Task.hasMany(Comment, { foreignKey: 'taskId', as: 'comments' });
Comment.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });
Comment.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Comment, { foreignKey: 'userId', as: 'comments' });

// RBAC & Activity Log Associations
User.hasMany(ActivityLog, { foreignKey: 'userId', as: 'activityLogs' });
ActivityLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Login History Associations
User.hasMany(LoginHistory, { foreignKey: 'userId', as: 'loginHistory' });
LoginHistory.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Role & Permission Associations
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'roleId', as: 'permissions' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permissionId', as: 'roles' });

// Meeting Associations
Meeting.belongsToMany(User, { through: MeetingParticipant, foreignKey: 'meetingId', as: 'participants' });
User.belongsToMany(Meeting, { through: MeetingParticipant, foreignKey: 'userId', as: 'meetings' });
Meeting.belongsTo(User, { foreignKey: 'organizerId', as: 'organizer' });
MeetingParticipant.belongsTo(User, { foreignKey: 'userId', as: 'user' });
MeetingParticipant.belongsTo(Meeting, { foreignKey: 'meetingId', as: 'meeting' });
Meeting.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });
Meeting.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });

// Chat Associations
User.hasMany(ChatMessage, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(ChatMessage, { foreignKey: 'receiverId', as: 'receivedMessages' });
ChatMessage.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
ChatMessage.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

// Training Associations
TrainingModule.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
User.hasMany(TrainingModule, { foreignKey: 'createdBy', as: 'createdModules' });

TrainingModule.hasMany(TrainingMaterial, { foreignKey: 'moduleId', as: 'materials', onDelete: 'CASCADE' });
TrainingMaterial.belongsTo(TrainingModule, { foreignKey: 'moduleId', as: 'module' });

TrainingModule.hasOne(TrainingQuiz, { foreignKey: 'moduleId', as: 'quiz', onDelete: 'CASCADE' });
TrainingQuiz.belongsTo(TrainingModule, { foreignKey: 'moduleId', as: 'module' });

TrainingQuiz.hasMany(TrainingQuestion, { foreignKey: 'quizId', as: 'questions', onDelete: 'CASCADE' });
TrainingQuestion.belongsTo(TrainingQuiz, { foreignKey: 'quizId', as: 'quiz' });

User.hasMany(TrainingProgress, { foreignKey: 'userId', as: 'trainingProgress' });
TrainingProgress.belongsTo(User, { foreignKey: 'userId', as: 'user' });

TrainingModule.hasMany(TrainingProgress, { foreignKey: 'moduleId', as: 'progressRecords' });
TrainingProgress.belongsTo(TrainingModule, { foreignKey: 'moduleId', as: 'module' });

User.hasMany(MaterialProgress, { foreignKey: 'userId', as: 'materialProgress' });
MaterialProgress.belongsTo(User, { foreignKey: 'userId', as: 'user' });

TrainingMaterial.hasMany(MaterialProgress, { foreignKey: 'materialId', as: 'progressRecords' });
MaterialProgress.belongsTo(TrainingMaterial, { foreignKey: 'materialId', as: 'material' });

module.exports = {
  User,
  Project,
  Task,
  TaskAssignee,
  TaskFollowup,
  Meeting,
  MeetingParticipant,
  Role,
  Permission,
  RolePermission,
  ActivityLog,
  SystemSetting,
  LoginHistory,
  Comment,
  Notification,
  File,
  TimeLog,
  ChatMessage,
  Presence,
  TrainingModule,
  TrainingMaterial,
  TrainingQuiz,
  TrainingQuestion,
  TrainingProgress,
  MaterialProgress
};
