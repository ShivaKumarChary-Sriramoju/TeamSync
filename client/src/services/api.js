import axios from 'axios';
import { setSocketToken } from './socket';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
});

let refreshPromise = null;
let onAuthFailure = null;

export const setOnAuthFailure = (fn) => {
  onAuthFailure = fn;
};

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
  setSocketToken(token);
};

const isAuthRoute = (url = '') =>
  ['/auth/login', '/auth/register', '/auth/refresh'].some((path) => url.includes(path));

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthRoute(originalRequest.url)) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${API_URL}/api/auth/refresh`, {}, { withCredentials: true, timeout: 8000 })
          .then((res) => {
            const { accessToken } = res.data;
            setAuthToken(accessToken);
            return accessToken;
          })
          .catch((refreshError) => {
            setAuthToken(null);
            onAuthFailure?.('Session expired, please sign in again');
            throw refreshError;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      const accessToken = await refreshPromise;
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    }
    return Promise.reject(error);
  }
);

export default api;
