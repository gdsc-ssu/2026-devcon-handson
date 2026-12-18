// 신년운세 카드 화면 렌더링.
// 2026-devcon-handson 저장소의 public/assets/card.js와 같은 파일. 수정 시 함께 바꿀 것.
(() => {
  // 카드 테두리: 왼쪽 위, 오른쪽 아래가 파인 GDG 템플릿 형태
  function framePath(w, h, tw, th, bw, bh, r) {
    const s = 0.75; // stroke 두께의 절반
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

  const field = (el, name) => el.querySelector(`[data-f="${name}"]`);

  function drawFrame(el) {
    // getBoundingClientRect는 등장 애니메이션(scale) 중의 줄어든 크기를 돌려주므로 레이아웃 크기를 쓴다
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const css = getComputedStyle(el);
    const px = (v) => parseFloat(css.getPropertyValue(v));
    field(el, 'frame').setAttribute('d', framePath(w, h, px('--tab-w'), px('--tab-h'), px('--foot-w'), px('--foot-h'), 14));
  }

  function attach(el) {
    new ResizeObserver(() => drawFrame(el)).observe(el);
  }

  function pillarEl(p) {
    const div = document.createElement('div');
    div.className = 'pillar' + (p.unknown ? ' unknown' : '');
    const cap = document.createElement('small');
    cap.textContent = p.cap;
    const stem = document.createElement('b');
    const branch = document.createElement('b');
    const kor = document.createElement('small');
    if (p.unknown) {
      stem.textContent = branch.textContent = '?';
      kor.textContent = '모름';
    } else {
      stem.textContent = p.han[0];
      stem.className = p.stemEl;
      branch.textContent = p.han[1];
      branch.className = p.branchEl;
      kor.textContent = p.kor;
    }
    div.append(cap, stem, branch, kor);
    return div;
  }

  function render(el, { name, saju, card, year }) {
    field(el, 'emoji').textContent = card.emoji;
    field(el, 'title').textContent = card.title;
    field(el, 'name').textContent = name;
    field(el, 'sub').textContent = `${year} 키워드 · ${card.keyword}`;
    field(el, 'fortune-label').textContent = `${year} 총운`;
    field(el, 'fortune').textContent = card.fortune;
    field(el, 'lucky').textContent = card.lucky;
    field(el, 'pillars').replaceChildren(...saju.pillars.map(pillarEl));

    const stats = field(el, 'stats');
    stats.replaceChildren();
    const fills = [];
    for (const s of card.scores) {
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

    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    drawFrame(el);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      for (const [fill, v] of fills) fill.style.width = v + '%';
    }));
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // 10월부터는 다가오는 해의 신년운세를 본다
  function targetYear(now = new Date()) {
    return now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);
  }

  window.DevConCard = { attach, render, targetYear };
})();
