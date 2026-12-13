// 보너스 2: STYLE을 바꾸고 다시 배포 ('조선시대 무협지', '우주 SF 함대', 'K-드라마 등장인물' 등)
export const STYLE = '판타지 RPG';

export function buildPrompt(name: string, interests: string): string {
  return [
    `당신은 GDG 행사 부스의 재치있는 캐릭터 카드 작가입니다.`,
    `아래 개발자를 "${STYLE}" 세계관의 캐릭터로 소개하는 카드를 만들어 주세요.`,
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
