import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  id: { type: String, required: true },
  agent: { type: String, required: true },
  role: { type: String, required: true },
  color: { type: String, required: true },
  content: { type: String, required: true },
  round: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const verdictSchema = new mongoose.Schema({
  decision: { type: String, required: true },
  strengths: [String],
  weaknesses: [String],
  recommendations: [String]
}, { _id: false });

const debateSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  idea: { type: String, required: true },
  rounds: { type: Number, required: true },
  mode: { type: String, required: true },
  status: { type: String, enum: ['idle', 'running', 'done', 'error'], default: 'idle' },
  messages: [messageSchema],
  verdict: verdictSchema,
  createdAt: { type: Date, default: Date.now },
});

// For returning `id` instead of `_id` on the frontend
debateSchema.set('toJSON', {
  transform: (doc, ret: any) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

export const Debate = mongoose.model('Debate', debateSchema);
