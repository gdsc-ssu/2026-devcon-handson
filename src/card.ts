import { GoogleGenAI } from '@google/genai';
import { buildPrompt, STYLE } from './prompt.js';

export interface Card {
  title: string;
  className: string;
  emoji: string;
  stats: { name: string; value: number }[];
  skill: string;
  motto: string;
}

const MODEL = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash';
const LOCATION = process.env.GOOGLE_CLOUD_LOCATION ?? 'global';

const cardSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    className: { type: 'string' },
    emoji: { type: 'string' },
    stats: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'integer', minimum: 0, maximum: 100 },
        },
        required: ['name', 'value'],
      },
    },
    skill: { type: 'string' },
    motto: { type: 'string' },
  },
  required: ['title', 'className', 'emoji', 'stats', 'skill', 'motto'],
};

// 프로젝트 ID는 메타데이터 서버에서 가져온다.
// 인증은 Cloud Run 서비스 계정 권한으로 처리되므로 API 키가 없다.
async function resolveProjectId(): Promise<string> {
  const fromEnv = process.env.GOOGLE_CLOUD_PROJECT;
  if (fromEnv) return fromEnv;
  const res = await fetch(
    'http://metadata.google.internal/computeMetadata/v1/project/project-id',
    { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(2000) },
  );
  if (!res.ok) throw new Error(`metadata server responded ${res.status}`);
  return res.text();
}

let clientPromise: Promise<GoogleGenAI> | undefined;
function getClient(): Promise<GoogleGenAI> {
  clientPromise ??= resolveProjectId().then(
    (project) => new GoogleGenAI({ vertexai: true, project, location: LOCATION }),
  );
  clientPromise.catch(() => (clientPromise = undefined));
  return clientPromise;
}

export async function generateCard(name: string, interests: string): Promise<Card> {
  const ai = await getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: buildPrompt(name, interests),
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: cardSchema,
      temperature: 1.0,
    },
  });
  const card = JSON.parse(response.text ?? '') as Card;
  card.stats = card.stats.slice(0, 4).map((s) => ({
    name: s.name,
    value: Math.max(0, Math.min(100, Math.round(s.value))),
  }));
  return card;
}

// Gemini 호출 실패 시 보여줄 기본 카드
export function fallbackCard(name: string, interests: string): Card {
  const seed = [...name].reduce((acc, ch) => acc + ch.codePointAt(0)!, 0);
  const stat = (offset: number) => 50 + ((seed * (offset + 7)) % 50);
  return {
    title: '아직 각성 전인',
    className: `${STYLE} 견습생`,
    emoji: '🥚',
    stats: [
      { name: '호기심', value: stat(1) },
      { name: '배포력', value: stat(2) },
      { name: '디버깅', value: stat(3) },
      { name: interests.split(/[,\s]+/)[0] || '잠재력', value: stat(4) },
    ],
    skill: '첫 배포 — 무언가를 클라우드에 올리는 데 성공했다!',
    motto: 'Gemini와 연결되면 진짜 능력이 드러난다',
  };
}
