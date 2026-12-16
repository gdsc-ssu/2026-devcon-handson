// 신년운세 카드를 인스타 스토리 크기(1080x1920) PNG로 그린다.
// 2026-devcon-handson 저장소의 public/assets/story.js와 같은 파일. 수정 시 함께 바꿀 것.
(() => {
  const W = 1080;
  const H = 1920;
  const S = 2.25; // 카드 폭 400px 기준 레이아웃을 1080px로 확대
  const UW = W / S;
  const UH = H / S;
  const SAFE_TOP = 112; // 스토리 상단 UI에 가리지 않는 영역 (약 250px)
  const SAFE_BOTTOM = 72;

  const FONT = '"Google Sans", "Noto Sans KR", system-ui, sans-serif';
  const MONO = '"Google Sans Code", "Noto Sans KR", ui-monospace, monospace';
  const SERIF = '"Noto Serif KR", "Noto Serif CJK KR", serif';
  const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const TEXT = '#f0f0f0';
  const MUTED = 'rgba(240, 240, 240, 0.62)';
  const LINE = 'rgba(240, 240, 240, 0.16)';
  const DIM = 'rgba(240, 240, 240, 0.25)';
  const ELEMENT = { wood: '#5cdb6d', fire: '#ff6b5c', earth: '#ffd427', metal: '#f0f0f0', water: '#57caff' };

  // DevCon 로고 (viewBox 346.7 x 99.1764)
  const BRACE_L = 'M1.89781 58.332H5.96115C7.40987 58.332 8.5831 59.5092 8.5831 60.9628V85.1555C8.5831 92.421 14.4518 98.3094 21.693 98.3094H32.1784C32.7589 98.3094 33.2263 97.838 33.2263 97.258V82.4976C33.2263 81.9152 32.7565 81.4463 32.1784 81.4463H24.1305C22.6818 81.4463 21.5085 80.2691 21.5085 78.8155V20.3438C21.5085 18.8903 22.6818 17.7131 24.1305 17.7131H32.1784C32.7589 17.7131 33.2263 17.2417 33.2263 16.6618V1.90132C33.2263 1.3189 32.7565 0.85 32.1784 0.85H21.693C14.4518 0.85 8.5831 6.73838 8.5831 14.0038V38.1793C8.5831 39.6329 7.40987 40.81 5.96115 40.81H1.89781C1.31733 40.81 0.85 41.2814 0.85 41.8614V57.2783C0.85 57.8607 1.31979 58.3296 1.89781 58.3296V58.332Z';
  const BRACE_R = 'M344.802 40.8273H340.739C339.29 40.8273 338.117 39.6501 338.117 38.1966V14.0038C338.117 6.73838 332.248 0.85 325.007 0.85H314.522C313.941 0.85 313.474 1.32137 313.474 1.90132V16.6618C313.474 17.2442 313.944 17.7131 314.522 17.7131H322.57C324.018 17.7131 325.191 18.8903 325.191 20.3439V78.8155C325.191 80.2691 324.018 81.4463 322.57 81.4463H314.522C313.941 81.4463 313.474 81.9176 313.474 82.4976V97.258C313.474 97.8405 313.944 98.3094 314.522 98.3094H325.007C332.248 98.3094 338.117 92.421 338.117 85.1555V60.9801C338.117 59.5265 339.29 58.3493 340.739 58.3493H344.802C345.383 58.3493 345.85 57.878 345.85 57.298V41.8811C345.85 41.2987 345.38 40.8298 344.802 40.8298V40.8273Z';
  const PILL = 'M280.378 62.7944H65.3217C55.4193 62.7944 47.3917 70.7485 47.3917 80.5604C47.3917 90.3723 55.4193 98.3264 65.3217 98.3264H280.378C290.28 98.3264 298.308 90.3723 298.308 80.5604C298.308 70.7485 290.28 62.7944 280.378 62.7944Z';

  const cssVar = (name, fallback) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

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

  // 공백 단위로 줄바꿈하고, 한 단어가 너무 길면 글자 단위로 자른다 (CSS keep-all과 비슷하게)
  function wrap(ctx, text, maxW) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxW) { line = next; continue; }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) {
        if (line && ctx.measureText(line + ch).width > maxW) { lines.push(line); line = ch; }
        else line += ch;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function ellipsis(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  function setSpacing(ctx, px) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`;
  }

  async function loadImage(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }

  async function draw({ name, saju, card, year, pill, foot, logoSrc }) {
    const accent = cssVar('--accent', '#4285f4');
    const soft = cssVar('--accent-soft', '#57caff');
    const boxes = [[`${year} 총운`, card.fortune], ['개운 처방', card.lucky]];
    const sub = `${year} 키워드 · ${card.keyword}`;

    // Noto Sans KR은 글자 범위별로 나뉘어 있어서, 실제로 그릴 글자로 미리 불러온다
    const sample = [name, card.title, sub, card.fortune, card.lucky, pill, foot,
      ...card.scores.map((s) => s.name), ...saju.pillars.map((p) => `${p.cap} ${p.kor ?? '모름'}`),
      'DevCon Google Developer Group 0123456789 ?'].join(' ');
    const hanja = saju.pillars.map((p) => p.han ?? '').join('');
    await Promise.all([
      ...[`700 26px ${FONT}`, `500 13px ${FONT}`, `400 15px ${FONT}`, `500 13px ${MONO}`]
        .map((f) => document.fonts.load(f, sample).catch(() => {})),
      document.fonts.load(`700 26px ${SERIF}`, hanja || '甲').catch(() => {}),
    ]);
    const logo = await loadImage(logoSrc);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.scale(S, S);
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, UW, UH);

    // 카드 높이 계산
    const CW = 400, PAD = 24, INNER = CW - PAD * 2, LH = 22.5, PH = 96;
    ctx.font = `400 15px ${FONT}`;
    const boxLines = boxes.map(([, text]) => wrap(ctx, text, INNER));
    const boxH = (n) => 16 + 14 + 15 + 4 + n * LH;
    const CH = 62 + 68 + 22 + PH + 22 + 97 + 6 + boxLines.reduce((a, l) => a + boxH(l.length), 0) + 74;

    const LOGO_W = 220, LOGO_H = LOGO_W * 99.1764 / 346.7;
    const total = LOGO_H + 16 + 24 + 28 + CH + 28 + 20;

    // 글이 길면 화면 안에 들어오도록 전체를 줄인다
    const k = Math.min(1, (UH - SAFE_TOP - SAFE_BOTTOM) / total);
    ctx.scale(k, k);
    const VW = UW / k, VH = UH / k;
    let y = Math.max(SAFE_TOP / k, (VH - total) / 2);

    // 로고
    ctx.save();
    ctx.translate((VW - LOGO_W) / 2, y);
    const lk = LOGO_W / 346.7;
    ctx.scale(lk, lk);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = '#1e1e1e';
    for (const [d, fill] of [[BRACE_L, '#f9ab00'], [BRACE_R, '#f9ab00'], [PILL, '#fff']]) {
      const p = new Path2D(d);
      ctx.fillStyle = fill;
      ctx.fill(p);
      ctx.stroke(p);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = `700 64px ${FONT}`;
    setSpacing(ctx, -1);
    ctx.fillText('DevCon', 173.3, 49.4);
    ctx.fillStyle = '#2f2f2f';
    ctx.font = `700 19px ${FONT}`;
    setSpacing(ctx, -0.2);
    ctx.fillText(pill, 172.9, 87);
    ctx.restore();
    y += LOGO_H + 16;

    // { } / / ;
    ctx.font = `500 20px ${MONO}`;
    setSpacing(ctx, 0);
    ctx.textAlign = 'left';
    const glyphs = [['{', '#4285f4'], ['}', '#ea4335'], ['/', '#f9ab00'], ['/', '#34a853'], [';', '#ff7daf']];
    const widths = glyphs.map(([g]) => ctx.measureText(g).width);
    let gx = (VW - (widths.reduce((a, b) => a + b, 0) + 6 * (glyphs.length - 1))) / 2;
    glyphs.forEach(([g, color], i) => {
      ctx.fillStyle = color;
      ctx.fillText(g, gx, y + 18);
      gx += widths[i] + 6;
    });
    y += 24 + 28;

    // 카드
    ctx.save();
    ctx.translate((VW - CW) / 2, y);
    const frame = new Path2D(framePath(CW, CH, 92, 40, 214, 54, 14));
    ctx.fillStyle = '#2a2a2a';
    ctx.fill(frame);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke(frame);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(2 + 11 + i * 28, 20, 10.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    let cy = 62;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(PAD, cy, 68, 68, 18);
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `40px ${EMOJI}`;
    ctx.fillText(card.emoji, PAD + 34, cy + 36);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    const tx = PAD + 68 + 16, tw = CW - PAD - tx;
    ctx.fillStyle = soft;
    ctx.font = `500 13px ${FONT}`;
    ctx.fillText(ellipsis(ctx, card.title, tw), tx, cy + 13);
    let size = 26;
    ctx.font = `700 ${size}px ${FONT}`;
    while (size > 16 && ctx.measureText(name).width > tw) ctx.font = `700 ${--size}px ${FONT}`;
    ctx.fillStyle = TEXT;
    setSpacing(ctx, -0.3);
    ctx.fillText(ellipsis(ctx, name, tw), tx, cy + 44);
    setSpacing(ctx, 0);
    ctx.fillStyle = MUTED;
    ctx.font = `400 14px ${FONT}`;
    ctx.fillText(ellipsis(ctx, sub, tw), tx, cy + 66);
    cy += 68 + 22;

    // 사주 네 기둥 (시·일·월·연)
    const GAP = 8, PW = (INNER - GAP * 3) / 4;
    saju.pillars.forEach((p, i) => {
      const px = PAD + i * (PW + GAP), mid = px + PW / 2;
      ctx.fillStyle = 'rgba(240, 240, 240, 0.06)';
      ctx.beginPath();
      ctx.roundRect(px, cy, PW, PH, 12);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = MUTED;
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText(p.cap, mid, cy + 17);
      ctx.font = `700 26px ${SERIF}`;
      if (p.unknown) {
        ctx.fillStyle = DIM;
        ctx.fillText('?', mid, cy + 47);
        ctx.fillText('?', mid, cy + 74);
      } else {
        ctx.fillStyle = ELEMENT[p.stemEl];
        ctx.fillText(p.han[0], mid, cy + 47);
        ctx.fillStyle = ELEMENT[p.branchEl];
        ctx.fillText(p.han[1], mid, cy + 74);
      }
      ctx.fillStyle = MUTED;
      ctx.font = `400 11px ${FONT}`;
      ctx.fillText(p.unknown ? '모름' : p.kor, mid, cy + 89);
    });
    ctx.textAlign = 'left';
    cy += PH + 22;

    const barX = PAD + 82 + 10, barW = INNER - 82 - 30 - 20;
    for (const s of card.scores) {
      const mid = cy + 8;
      ctx.fillStyle = TEXT;
      ctx.font = `400 13px ${FONT}`;
      ctx.fillText(ellipsis(ctx, s.name, 82), PAD, mid + 4.5);
      ctx.fillStyle = 'rgba(240, 240, 240, 0.1)';
      ctx.beginPath();
      ctx.roundRect(barX, mid - 4, barW, 8, 4);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(barX, mid - 4, Math.max(8, barW * s.value / 100), 8, 4);
      ctx.fill();
      ctx.fillStyle = TEXT;
      ctx.font = `500 13px ${MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText(String(s.value), PAD + INNER, mid + 4.5);
      ctx.textAlign = 'left';
      cy += 16 + 11;
    }
    cy += 6 - 11;

    boxes.forEach(([label], bi) => {
      const lines = boxLines[bi];
      cy += 16;
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(PAD, cy + 0.5);
      ctx.lineTo(PAD + INNER, cy + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      cy += 14;
      ctx.fillStyle = soft;
      ctx.font = `500 11px ${MONO}`;
      setSpacing(ctx, 1.5);
      ctx.fillText(label, PAD, cy + 11);
      setSpacing(ctx, 0);
      cy += 15 + 4;
      ctx.fillStyle = TEXT;
      ctx.font = `400 15px ${FONT}`;
      lines.forEach((l, i) => ctx.fillText(l, PAD, cy + 16 + i * LH));
      cy += lines.length * LH;
    });

    // 오른쪽 아래: GDG 로고 + 문구
    const fy = CH - 23;
    ctx.font = `500 13px ${FONT}`;
    const fw = ctx.measureText('Google Developer Group').width;
    ctx.drawImage(logo, CW - fw - 10 - 38, fy - 10.4, 38, 20.7);
    ctx.fillStyle = TEXT;
    ctx.fillText('Google Developer Group', CW - fw, fy - 2);
    ctx.fillStyle = accent;
    ctx.font = `500 11px ${FONT}`;
    ctx.fillText(foot, CW - fw, fy + 13);
    ctx.restore();
    y += CH + 28;

    ctx.fillStyle = MUTED;
    ctx.font = `400 13px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`#GDG  #DevCon  #${year}신년운세  #Gemini`, VW / 2, y + 14);

    return canvas;
  }

  // 공유 시트는 클릭 직후에 열어야 해서(iOS Safari), 카드가 나오면 이미지를 미리 만들어 둔다
  async function prepare(opts) {
    const canvas = await draw(opts);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const filename = `devcon-${opts.year}-${opts.name.replace(/[\\/:*?"<>|\s]+/g, '_')}.png`;
    return new File([blob], filename, { type: 'image/png' });
  }

  async function save(file) {
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.DevConStory = { draw, prepare, save };
})();
