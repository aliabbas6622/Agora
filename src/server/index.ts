import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import debateRoutes from './routes/debate.routes';
import authRoutes from './routes/auth.routes';
import codeRoutes from './routes/code.routes';

dotenv.config();

connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: [/http:\/\/localhost:\d+/], credentials: true }));
app.use(express.json());

// ─── Routes ───
app.use('/api/debate', debateRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/code', codeRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', provider: process.env.AI_PROVIDER || 'openai' });
});

app.listen(PORT, () => {
  console.log(`🟢 AGORA AI server running on http://localhost:${PORT}`);
  console.log(`   AI Provider: ${process.env.AI_PROVIDER || 'openai'}`);
});
