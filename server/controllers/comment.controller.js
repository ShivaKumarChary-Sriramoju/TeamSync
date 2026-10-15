import Comment from '../models/Comment.js';

export const listComments = async (req, res) => {
  const comments = await Comment.find({ taskId: req.params.taskId })
    .populate('userId', 'name email avatar')
    .sort('createdAt');
  res.json(comments);
};

export const addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Text required' });
    const comment = await Comment.create({
      taskId: req.params.taskId,
      workspaceId: req.params.id,
      userId: req.user._id,
      text: text.trim(),
    });
    await comment.populate('userId', 'name email avatar');
    const io = req.app.get('io');
    if (io) io.to(req.params.id).emit('comment:added', comment);
    res.status(201).json(comment);
  } catch {
    res.status(400).json({ message: 'Failed to add comment' });
  }
};
