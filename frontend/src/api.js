import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bloodnow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isLoginAttempt = url.includes('/auth/') && (url.includes('/login') || url.endsWith('/token'));

    // A stale or invalid token should not leave the UI looking logged in.
    if (status === 401 && !isLoginAttempt) {
      localStorage.removeItem('bloodnow_token');
      localStorage.removeItem('bloodnow_role');
      localStorage.removeItem('bloodnow_name');
      window.dispatchEvent(new Event('bloodnow:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map(d => d.msg).join(', ');
  return err?.message || 'Something went wrong. Please try again.';
};

export default api;
