// 양력 생년월일시로 사주팔자(네 기둥)와 오행 분포를 계산한다.
// 절기는 매달 같은 날로 근사하므로 절기 전후 하루쯤은 월주·연주가 다를 수 있다.
// 2026-devcon-handson-site 저장소의 public/assets/saju.js와 같은 계산. 수정 시 함께 바꿀 것.

const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
const STEMS_KO = [...'갑을병정무기경신임계'];
const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
const BRANCHES_KO = [...'자축인묘진사오미신유술해'];
type Element = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
const STEM_EL: Element[] = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];
const BRANCH_EL: Element[] = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water'];
const EL_KO: Record<Element, string> = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
// 양력 1~12월의 절입일 근삿값: 소한, 입춘, 경칩, 청명, 입하, 망종, 소서, 입추, 백로, 한로, 입동, 대설
const TERM_DAY = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];

export type Pillar =
  | { cap: string; unknown: true }
  | { cap: string; unknown?: false; stem: number; branch: number; han: string; kor: string; stemEl: Element; branchEl: Element };

export interface Saju {
  pillars: Pillar[];
  elements: Record<Element, number>;
  dayMaster: string;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

function jdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}

function pillar(cap: string, stem: number, branch: number): Pillar {
  return {
    cap, stem, branch,
    han: STEMS[stem] + BRANCHES[branch],
    kor: STEMS_KO[stem] + BRANCHES_KO[branch],
    stemEl: STEM_EL[stem],
    branchEl: BRANCH_EL[branch],
  };
}

export function yearPillar(y: number) {
  const i = mod(y - 4, 60);
  return pillar('연주', i % 10, i % 12) as Extract<Pillar, { stem: number }>;
}

// hour: 0~23 또는 null(모름). pillars는 전통 표기 순서(시·일·월·연)
export function calcSaju(y: number, m: number, d: number, hour: number | null): Saju {
  const sajuYear = m < 2 || (m === 2 && d < TERM_DAY[1]) ? y - 1 : y;
  const year = yearPillar(sajuYear);
  const mi = mod(d >= TERM_DAY[m - 1] ? m - 2 : m - 3, 12); // 0 = 寅월
  const month = pillar('월주', mod(year.stem * 2 + 2 + mi, 10), mod(mi + 2, 12));
  const di = mod(jdn(y, m, d) + (hour !== null && hour >= 23 ? 1 : 0) + 49, 60); // 23시부터는 다음 날 子시
  const day = pillar('일주', di % 10, di % 12) as Extract<Pillar, { stem: number }>;
  let time: Pillar = { cap: '시주', unknown: true };
  if (hour !== null) {
    const hb = Math.floor((hour + 1) / 2) % 12;
    time = pillar('시주', mod(day.stem * 2 + hb, 10), hb);
  }
  const pillars = [time, day, month, year];

  const elements: Record<Element, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const p of pillars) {
    if (p.unknown) continue;
    elements[p.stemEl]++;
    elements[p.branchEl]++;
  }
  return {
    pillars,
    elements,
    dayMaster: `${STEMS_KO[day.stem]}${EL_KO[day.stemEl]}(${STEMS[day.stem]})`,
  };
}

// 프롬프트에 넣을 요약
export function describeSaju(saju: Saju): string {
  return [
    `- 사주팔자: ${saju.pillars.map((p) => `${p.cap} ${p.unknown ? '모름' : `${p.han}(${p.kor})`}`).join(', ')}`,
    `- 일간: ${saju.dayMaster}`,
    `- 오행 분포: ${(Object.keys(saju.elements) as Element[]).map((k) => `${EL_KO[k]} ${saju.elements[k]}`).join(', ')}`,
  ].join('\n');
}

// 10월부터는 다가오는 해의 신년운세를 본다
export function targetYear(now = new Date()): number {
  return now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);
}
