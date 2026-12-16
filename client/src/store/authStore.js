import { create } from 'zustand';
import api, { setAuthToken, setOnAuthFailure } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const useAuthStore = create((set) => {
  setOnAuthFailure((message) => {
    disconnectSocket();
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false, sessionMessage: message });
  });

  return {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: true,
    sessionMessage: null,

    clearSessionMessage: () => set({ sessionMessage: null }),

    login: async (email, password) => {
      const response = await api.post('/auth/login', { email, password });
      const { accessToken, ...userData } = response.data;
      setAuthToken(accessToken);
      connectSocket(accessToken);
      set({ user: userData, accessToken, isAuthenticated: true, isLoading: false, sessionMessage: null });
      return userData;
    },

    register: async (name, email, password) => {
      const response = await api.post('/auth/register', { name, email, password });
      const { accessToken, ...userData } = response.data;
      setAuthToken(accessToken);
      connectSocket(accessToken);
      set({ user: userData, accessToken, isAuthenticated: true, isLoading: false, sessionMessage: null });
      return userData;
    },

    logout: async () => {
      await api.post('/auth/logout').catch(() => {});
      setAuthToken(null);
      disconnectSocket();
      set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false, sessionMessage: null });
    },

    checkAuth: async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      try {
        const response = await api.post('/auth/refresh', {}, { signal: ctrl.signal, timeout: 8000 });
        const { accessToken, ...userData } = response.data;
        setAuthToken(accessToken);
        connectSocket(accessToken);
        const user = userData._id ? userData : { _id: JSON.parse(atob(accessToken.split('.')[1])).id };
        set({ user, accessToken, isAuthenticated: true, isLoading: false });
      } catch {
        setAuthToken(null);
        disconnectSocket();
        set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
      } finally {
        clearTimeout(timer);
      }
    },
  };
});

export default useAuthStore;
