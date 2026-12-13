import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { seedInitialDatabase } from './db';
import { isGeminiConfigured } from './gemini';
import { aiRouter } from './routes/ai';
import { authRouter } from './routes/auth';
import { coursesRouter } from './routes/courses';
import { feedRouter } from './routes/feed';
import { messagesRouter } from './routes/messages';
import { notificationsRouter } from './routes/notifications';
import { opportunitiesRouter } from './routes/opportunities';
import { profileRouter } from './routes/profile';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

seedInitialDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'edugram-backend',
    geminiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api/feed', feedRouter);
app.use('/api/opportunities', opportunitiesRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/ai', aiRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[EduGram API Error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `EduGram backend API running on http://0.0.0.0:${PORT} (Gemini API: ${isGeminiConfigured() ? 'configured' : 'fallback mode - set GEMINI_API_KEY in .env'})`,
  );
});
