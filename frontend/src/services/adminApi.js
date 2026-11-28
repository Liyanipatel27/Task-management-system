import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const adminApi = axios.create({
    baseURL: `${API_URL}/admin`,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add token to each request
adminApi.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const getAdminUsersAPI = async () => (await adminApi.get('/users')).data;
export const createAdminUserAPI = async (data) => (await adminApi.post('/users', data)).data;
export const updateAdminUserAPI = async (id, data) => (await adminApi.put(`/users/${id}`, data)).data;
export const deleteAdminUserAPI = async (id) => (await adminApi.delete(`/users/${id}`)).data;
export const resetAdminPasswordAPI = async (id, newPassword) => (await adminApi.put(`/users/${id}/reset-password`, { newPassword })).data;
export const getAdminUserTrainingStatsAPI = async (id) => (await adminApi.get(`/users/${id}/training`)).data;
export const getAdminStatsAPI = async () => (await adminApi.get('/stats')).data;
export const exportStatsAPI = async () => (await adminApi.get('/stats/export', { responseType: 'blob' })).data;

export const getAdminProjectsAPI = async () => (await adminApi.get('/projects')).data;
export const getAdminTasksAPI = async () => (await adminApi.get('/tasks')).data;
export const updateAdminTaskStatusAPI = async (id, status) => (await adminApi.put(`/tasks/${id}/status`, { status })).data;
export const getAdminMeetingsAPI = async () => (await adminApi.get('/meetings')).data;
export const cancelAdminMeetingAPI = async (id) => (await adminApi.delete(`/meetings/${id}`)).data;
export const forceLogoutAllAPI = async () => (await adminApi.post('/security/force-logout-all')).data;
export const getAdminSettingsAPI = async () => (await adminApi.get('/settings')).data;
export const updateAdminSettingAPI = async (data) => (await adminApi.put('/settings', data)).data;
export const broadcastMessageAPI = async (data) => (await adminApi.post('/broadcast', data)).data;
export const getAdminLogsAPI = async (params) => (await adminApi.get('/logs', { params })).data;
export const getAdminLoginHistoryAPI = async () => (await adminApi.get('/security/login-history')).data;

// RBAC Management
export const getAdminRolesAPI = async () => (await adminApi.get('/roles')).data;
export const createAdminRoleAPI = async (data) => (await adminApi.post('/roles', data)).data;
export const updateAdminRoleAPI = async (id, data) => (await adminApi.put(`/roles/${id}`, data)).data;
export const deleteAdminRoleAPI = async (id) => (await adminApi.delete(`/roles/${id}`)).data;
export const getAdminPermissionsAPI = async () => (await adminApi.get('/permissions')).data;

export default adminApi;
