import { GoogleGenAI } from '@google/genai';
import { buildPrompt, type PromptInput } from './prompt.js';

export interface Fortune {
  title: string;
  keyword: string;
  emoji: string;
  scores: { name: string; value: number }[];
  fortune: string;
  lucky: string;
}

const MODEL = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash';
const LOCATION = process.env.GOOGLE_CLOUD_LOCATION ?? 'global';

const fortuneSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    keyword: { type: 'string' },
    emoji: { type: 'string' },
    scores: {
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
    fortune: { type: 'string' },
    lucky: { type: 'string' },
  },
  required: ['title', 'keyword', 'emoji', 'scores', 'fortune', 'lucky'],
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

export async function generateFortune(input: PromptInput): Promise<Fortune> {
  const ai = await getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: buildPrompt(input),
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: fortuneSchema,
      temperature: 1.0,
    },
  });
  const fortune = JSON.parse(response.text ?? '') as Fortune;
  fortune.scores = fortune.scores.slice(0, 4).map((s) => ({
    name: s.name,
    value: Math.max(0, Math.min(100, Math.round(s.value))),
  }));
  return fortune;
}

// Gemini 호출 실패 시 보여줄 기본 카드
export function fallbackFortune(name: string, year: number): Fortune {
  const seed = [...name].reduce((acc, ch) => acc + ch.codePointAt(0)!, 0);
  const score = (offset: number) => 50 + ((seed * (offset + 7)) % 50);
  return {
    title: '아직 점괘를 못 받은',
    keyword: '대기 중',
    emoji: '🔮',
    scores: [
      { name: '총운', value: score(1) },
      { name: '개발운', value: score(2) },
      { name: '재물운', value: score(3) },
      { name: '인연운', value: score(4) },
    ],
    fortune: `${year}년 첫 배포 성공! 도사(Gemini)와 연결되면 진짜 운세가 나와요.`,
    lucky: '권한 설정 다시 확인하기, 1분 뒤 새로고침',
  };
}
