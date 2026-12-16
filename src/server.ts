import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { fallbackFortune, generateFortune } from './fortune.js';
import { calcSaju, describeSaju, targetYear, yearPillar } from './saju.js';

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
    year: targetYear(),
  });
});

app.post('/api/fortune', async (req, res) => {
  const name = String(req.body?.name ?? '').trim().slice(0, 30);
  const interests = String(req.body?.interests ?? '').trim().slice(0, 100);
  const birth = String(req.body?.birth ?? '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const time = String(req.body?.time ?? '').match(/^(\d{2}):(\d{2})/);
  if (!name) {
    res.status(400).json({ error: '이름을 입력해 주세요.' });
    return;
  }
  const [y, m, d] = birth ? [+birth[1], +birth[2], +birth[3]] : [0, 0, 0];
  if (!birth || y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) {
    res.status(400).json({ error: '생년월일을 입력해 주세요.' });
    return;
  }
  const hour = time ? Math.min(23, +time[1]) : null;

  const year = targetYear();
  const saju = calcSaju(y, m, d, hour);
  const yp = yearPillar(year);
  const input = {
    name,
    birth: `${y}년 ${m}월 ${d}일 ${time ? `${+time[1]}시 ${+time[2]}분` : '(시간 모름)'}`,
    sajuText: describeSaju(saju),
    interests,
    year,
    yearHan: `${yp.kor}(${yp.han})`,
  };

  try {
    const fortune = await generateFortune(input);
    res.json({ name, year, saju, card: fortune, source: 'gemini' });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ severity: 'ERROR', message: `Gemini 호출 실패: ${message}` }));
    res.json({ name, year, saju, card: fallbackFortune(name, year), source: 'fallback', error: message });
  }
});

const port = Number(process.env.PORT ?? 8080);
app.listen(port, () => {
  console.log(`🚀 http://localhost:${port} 에서 실행 중`);
});
