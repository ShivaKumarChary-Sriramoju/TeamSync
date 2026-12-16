import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true });

messageSchema.index({ workspaceId: 1, createdAt: 1 });

export default mongoose.model('Message', messageSchema);
