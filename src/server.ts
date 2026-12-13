import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { fallbackCard, generateCard } from './card.js';

const app = express();
app.use(express.json({ limit: '10kb' }));

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
app.use(express.static(publicDir));

// K_SERVICE, K_REVISION은 Cloud Run이 주입
app.get('/api/info', (_req, res) => {
  res.json({
    service: process.env.K_SERVICE ?? 'local',
    revision: process.env.K_REVISION ?? 'local',
    theme: process.env.THEME ?? 'blue',
  });
});

app.post('/api/card', async (req, res) => {
  const name = String(req.body?.name ?? '').trim().slice(0, 30);
  const interests = String(req.body?.interests ?? '').trim().slice(0, 100);
  if (!name) {
    res.status(400).json({ error: '이름을 입력해 주세요.' });
    return;
  }

  try {
    const card = await generateCard(name, interests);
    res.json({ name, card, source: 'gemini' });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ severity: 'ERROR', message: `Gemini 호출 실패: ${message}` }));
    res.json({ name, card: fallbackCard(name, interests), source: 'fallback', error: message });
  }
});

const port = Number(process.env.PORT ?? 8080);
app.listen(port, () => {
  console.log(`🚀 http://localhost:${port} 에서 실행 중`);
});
