// 서버 없이 브라우저에서 Gemini API를 직접 호출한다. 키 전송 범위는 lite.html의 CSP로 제한.

const $ = (id) => document.getElementById(id);

// ?model=<id> 로 모델 교체 (리허설용)
const MODEL = new URLSearchParams(location.search).get('model') || 'gemini-3.5-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`;
$('model').textContent = `model ${MODEL}`;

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

// src/prompt.ts와 동일하게 유지
function buildPrompt(name, interests, style) {
  return [
    `당신은 GDG 행사 부스의 재치있는 캐릭터 카드 작가입니다.`,
    `아래 개발자를 "${style}" 세계관의 캐릭터로 소개하는 카드를 만들어 주세요.`,
    ``,
    `- 이름: ${name}`,
    `- 관심사: ${interests || '(알려주지 않음, 자유롭게 상상)'}`,
    ``,
    `규칙:`,
    `- 모든 텍스트는 한국어, 유쾌하고 긍정적인 톤`,
    `- title: 이름 앞에 붙는 칭호 (15자 이내)`,
    `- className: 세계관에 맞는 직업 (관심사 기술을 반영, 12자 이내)`,
    `- emoji: 캐릭터를 나타내는 이모지 1개`,
    `- stats: 관심사와 관련된 능력치 4개, 각 value는 40~99`,
    `- skill: 필살기 이름과 한 줄 설명 (50자 이내)`,
    `- motto: 캐릭터의 좌우명 (40자 이내)`,
  ].join('\n');
}

async function generateCard(key, name, interests, style) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildPrompt(name, interests, style) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: cardSchema,
        temperature: 1.0,
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(explain(res.status, data.error));

  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('');
  if (!text) throw new Error('Gemini가 빈 응답을 보냈어요. 한 번 더 눌러 주세요.');

  const card = JSON.parse(text);
  card.stats = card.stats.slice(0, 4).map((s) => ({
    name: s.name,
    value: Math.max(0, Math.min(100, Math.round(s.value))),
  }));
  return card;
}

function explain(status, err = {}) {
  const reason = err.details?.find((d) => d.reason)?.reason ?? '';
  const msg = err.message ?? '';
  if (reason === 'API_KEY_INVALID' || /API key not valid/i.test(msg)) {
    return '키가 올바르지 않아요. AI Studio에서 키 전체를 다시 복사해 주세요.';
  }
  if (status === 403 && /SERVICE_DISABLED|has not been used|disabled/i.test(reason + msg)) {
    return '프로젝트에서 Gemini API가 아직 켜지는 중이에요. 1분 뒤 다시 시도해 주세요.';
  }
  if (status === 403) {
    return '이 키로는 호출 권한이 없어요. 키를 만든 프로젝트가 맞는지 확인해 주세요. (' + msg + ')';
  }
  if (status === 429) {
    return '호출 한도를 넘었어요. 잠시 뒤 다시 시도하거나, 키가 크레딧 프로젝트에서 만들어졌는지 확인해 주세요.';
  }
  if (status === 404) {
    return `모델(${MODEL})을 찾을 수 없어요. 부스 스태프에게 알려 주세요.`;
  }
  return `요청 실패 (${status}) ${msg}`;
}

// 카드 테두리 (public/index.html과 동일)
function framePath(w, h, tw, th, bw, bh, r) {
  const s = 0.75;
  const L = s, T = s, R = w - s, B = h - s;
  return [
    `M ${tw + r} ${T}`,
    `H ${R - r}`, `A ${r} ${r} 0 0 1 ${R} ${T + r}`,
    `V ${B - bh - r}`, `A ${r} ${r} 0 0 1 ${R - r} ${B - bh}`,
    `H ${R - bw + r}`, `A ${r} ${r} 0 0 0 ${R - bw} ${B - bh + r}`,
    `V ${B - r}`, `A ${r} ${r} 0 0 1 ${R - bw - r} ${B}`,
    `H ${L + r}`, `A ${r} ${r} 0 0 1 ${L} ${B - r}`,
    `V ${th + r}`, `A ${r} ${r} 0 0 1 ${L + r} ${th}`,
    `H ${tw - r}`, `A ${r} ${r} 0 0 0 ${tw} ${th - r}`,
    `V ${T + r}`, `A ${r} ${r} 0 0 1 ${tw + r} ${T}`,
    'Z',
  ].join(' ');
}
const card = $('card');
function drawFrame() {
  const { width: w, height: h } = card.getBoundingClientRect();
  if (!w || !h) return;
  const css = getComputedStyle(card);
  const px = (v) => parseFloat(css.getPropertyValue(v));
  $('frame-path').setAttribute('d', framePath(w, h, px('--tab-w'), px('--tab-h'), px('--foot-w'), px('--foot-h'), 14));
}
new ResizeObserver(drawFrame).observe(card);

// bfcache 복원 시 키 입력값 제거
window.addEventListener('pageshow', () => { $('key').value = ''; });

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('submit');
  $('error').textContent = '';
  btn.disabled = true;
  btn.textContent = 'Gemini가 고민 중…';
  try {
    const name = $('name').value.trim().slice(0, 30);
    const interests = $('interests').value.trim().slice(0, 100);
    const c = await generateCard($('key').value.trim(), name, interests, $('style').value);
    render(name, c);
    $('after').classList.remove('hidden');
  } catch (err) {
    $('error').textContent = '⚠️ ' + (err instanceof SyntaxError ? '응답을 읽지 못했어요. 한 번 더 눌러 주세요.' : err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '다시 뽑기';
  }
});

let story;
$('save').addEventListener('click', async () => {
  try {
    await DevConStory.save(await story);
  } catch {
    $('error').textContent = '⚠️ 이미지를 만들지 못했어요. 화면을 캡처해 주세요.';
  }
});

function render(name, c) {
  $('c-emoji').textContent = c.emoji;
  $('c-title').textContent = c.title;
  $('c-name').textContent = name;
  $('c-class').textContent = c.className;
  $('c-skill').textContent = c.skill;
  $('c-motto').textContent = '“' + c.motto + '”';

  const stats = $('c-stats');
  stats.replaceChildren();
  const fills = [];
  for (const s of c.stats) {
    const row = document.createElement('div');
    row.className = 'stat';
    const label = document.createElement('span');
    label.textContent = s.name;
    const bar = document.createElement('div');
    bar.className = 'bar';
    const fill = document.createElement('div');
    bar.append(fill);
    const value = document.createElement('b');
    value.textContent = s.value;
    row.append(label, bar, value);
    stats.append(row);
    fills.push([fill, s.value]);
  }

  card.classList.remove('show');
  void card.offsetWidth;
  card.classList.add('show');
  drawFrame();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const [fill, v] of fills) fill.style.width = v + '%';
  }));
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const save = $('save');
  save.classList.remove('hidden');
  save.disabled = true;
  story = DevConStory.prepare({
    name, card: c, pill: 'Gemini API 핸즈온', foot: 'DevCon · Gemini API', logoSrc: 'assets/gdg-logo-color.svg',
  });
  story.finally(() => { save.disabled = false; }).catch(() => {});
}
