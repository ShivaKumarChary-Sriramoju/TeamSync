import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Workspace from '../models/Workspace.js';

export const socketAuth = (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Auth error'));
  try {
    socket.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    next(new Error('Auth error'));
  }
};

export const joinWorkspace = async (socket, wsId, ack) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(wsId)) {
      ack?.({ ok: false, message: 'Invalid workspace' });
      return false;
    }
    const ws = await Workspace.findOne({ _id: wsId, 'members.userId': socket.userId });
    if (!ws) {
      ack?.({ ok: false, message: 'Forbidden' });
      return false;
    }
    await socket.join(wsId.toString());
    ack?.({ ok: true });
    return true;
  } catch {
    ack?.({ ok: false, message: 'Error' });
    return false;
  }
};

export const registerSockets = (io) => {
  io.use(socketAuth);
  io.on('connection', (socket) => {
    try {
      if (socket.userId) socket.join(`user:${socket.userId}`);
    } catch {}
    socket.on('workspace:join', (wsId, ack) => joinWorkspace(socket, wsId, ack));
    socket.on('workspace:leave', (wsId) => {
      try { if (wsId) socket.leave(wsId.toString()); } catch {}
    });
    socket.on('chat:typing', (payload) => {
      try {
        const { workspaceId, name, isTyping } = payload || {};
        if (!workspaceId || !socket.rooms.has(workspaceId.toString())) return;
        socket.to(workspaceId.toString()).emit('chat:typing', {
          userId: socket.userId,
          name: name || 'Someone',
          isTyping: isTyping !== false,
        });
      } catch {}
    });
    socket.on('error', (err) => console.error('Socket error:', err.message));
  });
};
