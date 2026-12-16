import Task from '../models/Task.js';
import { createTaskSchema, moveTaskSchema } from '../validators/board.validator.js';

const emit = (req, event, data) => {
  const io = req.app.get('io');
  if (!io || !req.params.id) return;
  const payload = data?.toObject ? data.toObject() : { ...data };
  if (req.user?._id) payload.actorId = req.user._id.toString();
  io.to(req.params.id).emit(event, payload);
};

const notifyAssignee = (req, task) => {
  const io = req.app.get('io');
  const assigneeId = task.assigneeId?.toString();
  if (!io || !assigneeId || assigneeId === req.user?._id?.toString()) return;
  io.to(`user:${assigneeId}`).emit('notification:new', {
    id: `task-${task._id}-${Date.now()}`,
    type: 'task',
    workspaceId: req.params.id,
    workspaceName: req.workspace?.name || 'Workspace',
    text: `Task assigned to you: ${task.title}`,
    createdAt: new Date().toISOString(),
  });
};

export const listTasks = async (req, res) => {
  const tasks = await Task.find({ boardId: req.params.boardId }).sort('order');
  res.json(tasks);
};

export const createTask = async (req, res) => {
  try {
    const data = createTaskSchema.parse(req.body);
    const task = await Task.create({ ...data, boardId: req.params.boardId });
    emit(req, 'task:created', task);
    notifyAssignee(req, task);
    res.status(201).json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

export const moveTask = async (req, res) => {
  try {
    const { columnId, order } = moveTaskSchema.parse(req.body);
    const task = await Task.findOne({ _id: req.params.taskId, boardId: req.params.boardId });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.memberRole === 'member' && task.assigneeId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    task.columnId = columnId;
    task.order = order;
    await task.save();
    emit(req, 'task:moved', task);
    res.json(task);
  } catch { res.status(400).json({ message: 'Invalid data' }); }
};

export const editTask = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.taskId, boardId: req.params.boardId });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.memberRole === 'member' && task.assigneeId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const prevAssignee = task.assigneeId?.toString();
    Object.assign(task, req.body);
    await task.save();
    emit(req, 'task:updated', task);
    if (task.assigneeId && task.assigneeId.toString() !== prevAssignee) notifyAssignee(req, task);
    res.json(task);
  } catch { res.status(400).json({ message: 'Invalid data' }); }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.taskId, boardId: req.params.boardId });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    emit(req, 'task:deleted', { _id: req.params.taskId, boardId: req.params.boardId });
    res.json({ message: 'Task deleted' });
  } catch { res.status(400).json({ message: 'Invalid data' }); }
};
