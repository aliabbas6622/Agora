import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import debateRoutes from './routes/debate.routes';
import authRoutes from './routes/auth.routes';
import codeRoutes from './routes/code.routes';
import ragRoutes from './routes/rag.routes';

import path from 'path';
dotenv.config();

const rootPath = process.cwd();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: [/http:\/\/localhost:\d+/], credentials: true }));
app.use(express.json());

// Serve static files from the project root (where genduet.html lives)
// rootPath is already process.cwd()
app.use(express.static(rootPath));

app.get('/', (req, res) => {
  res.sendFile(path.join(rootPath, 'genduet.html'));
});

// ─── Routes ───
app.use('/api/debate', debateRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/code', codeRoutes);
app.use('/api/rag', ragRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', provider: process.env.AI_PROVIDER || 'openai' });
});

app.listen(PORT, () => {
  console.log(`🟢 AGORA AI server running on http://localhost:${PORT}`);
  console.log(`   AI Provider: ${process.env.AI_PROVIDER || 'openai'}`);
});
