import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const managerApi = axios.create({
    baseURL: `${API_URL}/manager`,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add token to each request
managerApi.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Projects
export const getManagerProjectsAPI = async () => (await managerApi.get('/projects')).data;
export const createManagerProjectAPI = async (data) => (await managerApi.post('/projects', data)).data;
export const updateManagerProjectAPI = async (id, data) => (await managerApi.put(`/projects/${id}`, data)).data;
export const deleteManagerProjectAPI = async (id) => (await managerApi.delete(`/projects/${id}`)).data;

// Team
export const getManagerTeamAPI = async () => (await managerApi.get('/team')).data;

// Tasks
export const getManagerTasksAPI = async (params) => (await managerApi.get('/tasks', { params })).data;
export const createManagerTaskAPI = async (data) => (await managerApi.post('/tasks', data)).data;
export const updateManagerTaskAPI = async (id, data) => (await managerApi.put(`/tasks/${id}`, data)).data;
export const deleteManagerTaskAPI = async (id) => (await managerApi.delete(`/tasks/${id}`)).data;
export const addTaskCommentAPI = async (taskId, data) => (await managerApi.post(`/tasks/${taskId}/comments`, data)).data;
export const approveTaskAPI = async (id) => (await managerApi.post(`/tasks/${id}/approve`)).data;
export const rejectTaskAPI = async (id, feedback) => (await managerApi.post(`/tasks/${id}/reject`, { feedback })).data;

// Meetings
export const getManagerMeetingsAPI = async () => (await managerApi.get('/meetings')).data;
export const createManagerMeetingAPI = async (data) => (await managerApi.post('/meetings', data)).data;
export const updateManagerMeetingAPI = async (id, data) => (await managerApi.put(`/meetings/${id}`, data)).data;
export const getMeetingAttendanceAPI = async (id) => (await managerApi.get(`/meetings/${id}/attendance`)).data;

// Analytics & Calendar
export const getManagerPerformanceAPI = async () => (await managerApi.get('/performance')).data;
export const getManagerAnalyticsAPI = async () => (await managerApi.get('/analytics')).data;
export const getManagerCalendarAPI = async () => (await managerApi.get('/calendar')).data;

export default managerApi;
