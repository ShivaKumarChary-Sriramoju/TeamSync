import mongoose from 'mongoose';

const readStateSchema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lastReadAt: { type: Date, default: Date.now },
});

readStateSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });

export default mongoose.model('ReadState', readStateSchema);
