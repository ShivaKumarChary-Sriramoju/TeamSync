import Workspace from '../models/Workspace.js';
import Message from '../models/Message.js';
import ReadState from '../models/ReadState.js';
import { createWorkspaceSchema } from '../validators/workspace.validator.js';

export const listWorkspaces = async (req, res) => {
  const workspaces = await Workspace.find({ 'members.userId': req.user._id }).lean();
  const reads = await ReadState.find({ userId: req.user._id }).lean();
  const readMap = new Map(reads.map((r) => [r.workspaceId.toString(), r.lastReadAt]));

  const withUnread = await Promise.all(
    workspaces.map(async (w) => {
      const lastReadAt = readMap.get(w._id.toString());
      const filter = { workspaceId: w._id, senderId: { $ne: req.user._id } };
      if (lastReadAt) filter.createdAt = { $gt: lastReadAt };
      const unreadCount = await Message.countDocuments(filter);
      return { ...w, unreadCount };
    })
  );
  res.json(withUnread);
};

export const createWorkspace = async (req, res) => {
  try {
    const { name } = createWorkspaceSchema.parse(req.body);
    const workspace = await Workspace.create({
      name, ownerId: req.user._id, members: [{ userId: req.user._id, role: 'admin' }]
    });
    res.status(201).json({ ...workspace.toObject(), unreadCount: 0 });
  } catch { res.status(400).json({ message: 'Invalid data' }); }
};

export const getWorkspace = async (req, res) => {
  await req.workspace.populate('members.userId', 'name email avatar');
  res.json(req.workspace);
};

export const deleteWorkspace = async (req, res) => {
  await Workspace.findByIdAndDelete(req.workspace._id);
  res.json({ message: 'Workspace deleted' });
};
