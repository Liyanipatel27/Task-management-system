import axios from 'axios';

// 3. Setup base URL
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

// 6. Request Interceptor: Auto-attach JWT Bearer token into headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }, 
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear expired session data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Redirect to login to re-authenticate
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// 4. Expose Auth APIs
export const loginAPI = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const registerAPI = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

// Extracted Application APIs
export const getUsersAPI = async () => {
  const response = await api.get('/users');
  return response.data;
};

export const getUserProfileAPI = async () => {
  const response = await api.get('/users/profile');
  return response.data;
};

export const updateUserProfileAPI = async (data) => {
  const response = await api.put('/users/profile', data);
  return response.data;
};

export const getProjectsAPI = async () => (await api.get('/projects')).data;
export const getActivitiesAPI = async () => (await api.get('/activities')).data;
export const getActivitiesByTargetAPI = async (type, id) => (await api.get(`/activities/${type}/${id}`)).data;

export const updateUserStatusAPI = async (status) => {
  const response = await api.put('/users/status', { status });
  return response.data;
};

export const createProjectAPI = async (projectData) => {
  const response = await api.post('/projects', projectData);
  return response.data;
};

export const getProjectByIdAPI = async (id) => {
  const response = await api.get(`/projects/${id}`);
  return response.data;
};

export const updateProjectAPI = async (id, data) => {
  const response = await api.put(`/projects/${id}`, data);
  return response.data;
};

export const deleteProjectAPI = async (id) => {
  const response = await api.delete(`/projects/${id}`);
  return response.data;
};

export const createMeetingAPI = async (meetingData, force = false) => {
  const response = await api.post(`/meetings${force ? '?force=true' : ''}`, meetingData);
  return response.data;
};

export const getMeetingsAPI = async () => {
  const response = await api.get('/meetings');
  return response.data;
};

export const getMeetingByIdAPI = async (id) => {
  const response = await api.get(`/meetings/${id}`);
  return response.data;
};

export const createTaskAPI = async (taskData) => {
  const response = await api.post('/tasks', taskData);
  return response.data;
};

export const getTasksAPI = async () => {
  const response = await api.get('/tasks');
  return response.data;
};

export const updateTaskStatusAPI = (id, status) => api.put(`/tasks/${id}`, { status }).then(res => res.data);
export const updateTaskPriorityAPI = (taskId, priority) => api.patch(`/tasks/${taskId}/priority`, { priority }).then(res => res.data);

export const getTaskByIdAPI = async (id) => {
  const response = await api.get(`/tasks/${id}`);
  return response.data;
};

export const updateTaskDetailsAPI = (id, data) => api.patch(`/tasks/${id}/details`, data).then(res => res.data);
export const updateTaskChecklistAPI = (id, checklist) => api.patch(`/tasks/${id}/checklist`, { checklist }).then(res => res.data);

export const getDailyTasksAPI = async (date) => {
  const response = await api.get('/tasks/daily', { params: { date } });
  return response.data;
};

export const getDailyReportAPI = async (date) => {
  const response = await api.get('/tasks/daily/report', { params: { date } });
  return response.data;
};

export const deleteTaskAPI = async (id) => {
  const response = await api.delete(`/tasks/${id}`);
  return response.data;
};

export const getTaskCommentsAPI = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/comments`);
  return response.data;
};

export const addCommentAPI = async (taskId, text) => {
  const response = await api.post(`/tasks/${taskId}/comments`, { text });
  return response.data;
};

export const getNotificationSummaryAPI = async () => {
  const response = await api.get('/notifications/summary');
  return response.data;
};

export const getNotificationsAPI = async () => {
    const response = await api.get('/notifications');
    return response.data;
};

export const markNotificationReadAPI = async (id) => {
    const response = await api.put(`/notifications/${id}/read`);
    return response.data;
};

export const deleteNotificationAPI = async (id) => {
    const response = await api.delete(`/notifications/${id}`);
    return response.data;
};

export const markMessagesAsReadAPI = async (senderId) => {
    const response = await api.put(`/chat/read/${senderId}`);
    return response.data;
};

// Meeting System v2
export const respondToMeetingAPI = async (id, status) => {
  const response = await api.post(`/meetings/${id}/respond`, { status });
  return response.data;
};

export const getMeetingParticipantsAPI = async (id) => {
  const response = await api.get(`/meetings/${id}/participants`);
  return response.data;
};

export const checkAvailabilityAPI = async (params) => {
  const response = await api.get('/meetings/availability', { params });
  return response.data;
};

export const deleteMeetingAPI = async (id) => {
  const response = await api.delete(`/meetings/${id}`);
  return response.data;
};

export const rescheduleMeetingAPI = async (id, meetingData, force = false) => {
  const response = await api.put(`/meetings/${id}/reschedule${force ? '?force=true' : ''}`, meetingData);
  return response.data;
};

export const getPublicMeetingByIdAPI = async (id) => {
  const response = await api.get(`/meetings/public/${id}`);
  return response.data;
};

// Employee Module APIs
export const getEmployeeTasksAPI = async (params) => {
  const response = await api.get('/employee/tasks', { params });
  return response.data;
};

export const updateEmployeeTaskStatusAPI = async (taskId, status) => {
  const response = await api.patch(`/employee/tasks/${taskId}/status`, { status });
  return response.data;
};

export const addEmployeeCommentAPI = async (taskId, content) => {
  const response = await api.post(`/employee/tasks/${taskId}/comments`, { content });
  return response.data;
};

export const startTaskTimerAPI = async (taskId) => {
  const response = await api.post(`/employee/tasks/${taskId}/timer/start`);
  return response.data;
};

export const stopTaskTimerAPI = async (taskId) => {
  const response = await api.post(`/employee/tasks/${taskId}/timer/stop`);
  return response.data;
};

export const getEmployeeStatsAPI = async () => {
  const response = await api.get('/employee/stats');
  return response.data;
};

export const uploadTaskFileAPI = async (taskId, formData) => {
    const response = await api.post(`/tasks/${taskId}/upload`, formData);
    return response.data;
};

export const getTaskFilesAPI = async (taskId) => {
    const response = await api.get(`/tasks/${taskId}/files`);
    return response.data;
};

// Project File Management
export const uploadProjectFileAPI = async (projectId, formData) => {
    const response = await api.post(`/projects/${projectId}/upload`, formData);
    return response.data;
};

export const getProjectFilesAPI = async (projectId) => {
    const response = await api.get(`/projects/${projectId}/files`);
    return response.data;
};

// Chat APIs
export const getChatUsersAPI = async () => {
    const response = await api.get('/chat/users');
    return response.data;
};

export const getRecentChatsAPI = async () => {
    const response = await api.get('/chat/recent');
    return response.data;
};

export const getChatHistoryAPI = async (otherUserId, limit = 20, offset = 0) => {
    const response = await api.get(`/chat/history/${otherUserId}?limit=${limit}&offset=${offset}`);
    return response.data;
};

export const uploadChatFileAPI = (formData) => api.post('/chat/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
}).then(res => res.data);

export const editMessageAPI = (messageId, content) => api.put(`/chat/${messageId}`, { content }).then(res => res.data);
export const deleteMessageAPI = (messageId, mode = 'me') => api.delete(`/chat/${messageId}`, { data: { mode } }).then(res => res.data);
export const bulkDeleteMessagesAPI = (messageIds, mode = 'me') => api.post('/chat/bulk-delete', { messageIds, mode }).then(res => res.data);
export const deleteChatHistoryAPI = (otherUserId) => api.delete(`/chat/history/${otherUserId}`).then(res => res.data);
export const toggleMuteUserAPI = (otherUserId) => api.post(`/chat/mute/${otherUserId}`).then(res => res.data);
export const reactToMessageAPI = (messageId, emoji) => api.post(`/chat/${messageId}/react`, { emoji }).then(res => res.data);

export const updateProfilePhotoAPI = async (formData) => {
    const response = await api.put('/users/profile-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

// Training APIs
export const createTrainingModuleAPI = (data) => api.post('/training/modules', data).then(res => res.data);
export const getTrainingModulesAPI = () => api.get('/training/modules').then(res => res.data);
export const getTrainingModuleDetailsAPI = (id) => api.get(`/training/modules/${id}`).then(res => res.data);
export const updateTrainingModuleAPI = (id, data) => api.put(`/training/modules/${id}`, data).then(res => res.data);
export const deleteTrainingModuleAPI = (id) => api.delete(`/training/modules/${id}`).then(res => res.data);

export const uploadTrainingMaterialAPI = (formData) => api.post('/training/materials', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
}).then(res => res.data);
export const deleteTrainingMaterialAPI = (id) => api.delete(`/training/materials/${id}`).then(res => res.data);

export const createTrainingQuizAPI = (data) => api.post('/training/quizzes', data).then(res => res.data);
export const addTrainingQuestionAPI = (data) => api.post('/training/questions', data).then(res => res.data);
export const deleteTrainingQuestionAPI = (id) => api.delete(`/training/questions/${id}`).then(res => res.data);

export const getMyTrainingProgressAPI = () => api.get('/training/my-progress').then(res => res.data);
export const markTrainingMaterialCompleteAPI = (id, watchTimeSeconds) => api.post(`/training/materials/${id}/complete`, { watchTimeSeconds }).then(res => res.data);
export const getTrainingQuizAttemptAPI = (moduleId) => api.get(`/training/quizzes/${moduleId}/attempt`).then(res => res.data);
export const submitTrainingQuizAttemptAPI = (moduleId, answers) => api.post(`/training/quizzes/${moduleId}/submit`, { answers }).then(res => res.data);

export default api;
