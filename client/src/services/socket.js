import { io } from 'socket.io-client';

const rawUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const SOCKET_URL = rawUrl.replace(/\/+$/, '');

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
  withCredentials: true,
});

export const setSocketToken = (token) => {
  socket.auth = token ? { token } : {};
};

export const connectSocket = (token) => {
  if (!token) return;
  setSocketToken(token);
  if (!socket.connected) socket.connect();
};

export const disconnectSocket = () => {
  if (socket.connected) socket.disconnect();
};

export default socket;
