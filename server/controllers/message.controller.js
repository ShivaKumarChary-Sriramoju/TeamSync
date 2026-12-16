import mongoose from 'mongoose';
import Message from '../models/Message.js';
import ReadState from '../models/ReadState.js';
import { createMessageSchema } from '../validators/message.validator.js';

export const listMessages = async (req, res) => {
  const query = { workspaceId: req.params.id };
  const { before } = req.query;
  if (before) {
    if (mongoose.Types.ObjectId.isValid(before)) {
      query._id = { $lt: before };
    } else if (!Number.isNaN(Date.parse(before))) {
      query.createdAt = { $lt: new Date(before) };
    }
  }
  const messages = await Message.find(query)
    .sort({ createdAt: -1, _id: -1 })
    .limit(30)
    .populate('senderId', 'name email avatar');
  res.json(messages.reverse());
};

export const createMessage = async (req, res) => {
  try {
    const { text } = createMessageSchema.parse(req.body);
    const message = await Message.create({
      workspaceId: req.params.id,
      senderId: req.user._id,
      text,
    });
    await message.populate('senderId', 'name email avatar');

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.id).emit('chat:message', message);
      const senderId = req.user._id.toString();
      req.workspace?.members?.forEach((m) => {
        const memberId = (m.userId?._id || m.userId).toString();
        if (memberId !== senderId) {
          io.to(`user:${memberId}`).emit('notification:new', {
            id: message._id.toString(),
            type: 'chat',
            workspaceId: req.params.id,
            workspaceName: req.workspace.name,
            text: `New chat message in ${req.workspace.name}`,
            createdAt: message.createdAt,
          });
        }
      });
    }
    res.status(201).json(message);
  } catch (err) {
    const msg = err.issues?.[0]?.message || err.errors?.[0]?.message || 'Invalid message';
    res.status(400).json({ message: msg });
  }
};

export const markChatRead = async (req, res) => {
  const lastReadAt = new Date();
  await ReadState.findOneAndUpdate(
    { workspaceId: req.params.id, userId: req.user._id },
    { lastReadAt },
    { upsert: true, new: true }
  );
  res.json({ ok: true, lastReadAt });
};
