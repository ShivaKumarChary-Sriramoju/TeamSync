import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { createServer } from 'http';
import { Server } from 'socket.io';

import connectDB from './config/db.js';
import Workspace from './models/Workspace.js';
import authRoutes from './routes/auth.routes.js';
import workspaceRoutes from './routes/workspace.routes.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';

dotenv.config({ quiet: true });

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL, methods: ['GET', 'POST', 'PATCH', 'DELETE'], credentials: true }
});
app.set('io', io);

connectDB();
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use('/api/', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Auth error'));
  try {
    socket.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch { next(new Error('Auth error')); }
});

io.on('connection', (socket) => {
  socket.on('workspace:join', async (wsId) => {
    try {
      const ws = await Workspace.findOne({ _id: wsId, 'members.userId': socket.userId });
      if (ws) socket.join(wsId.toString());
    } catch {}
  });
  socket.on('workspace:leave', (wsId) => { if (wsId) socket.leave(wsId.toString()); });
  socket.on('disconnect', () => {});
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'test') httpServer.listen(PORT);

export { app, httpServer };
