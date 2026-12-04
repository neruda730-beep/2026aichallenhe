// 2046 교신 — Neo-Brutalist Editorial 판
// 같은 대본·타이밍을 잡지 지면 문법(굵은 테두리, 딱딱한 그림자, 원색 블록, 거대한 타이포)으로 다시 그립니다.
// renderAt(t) 는 같은 t 에 언제나 같은 그림을 그립니다.
(() => {
  const VERT = new URLSearchParams(location.search).get('fmt') === '9x16';
  const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080, FPS = 30, DUR = 38.4;
  const SANS = '"Noto Sans KR", sans-serif';
  const MONO = '"Nanum Gothic Coding", monospace';
  const K = { paper: '#F2EEE3', ink: '#111111', yellow: '#FFE135', red: '#FF4D2E', blue: '#2F45FF', white: '#FFFFFF', pale: '#E4DFD1', grey: '#6f6a5f' };
  const PAD = VERT ? 64 : 96, HEAD = 78, TICK = 68, CW = W - 2 * PAD;

  // ── 기본 도구 ──────────────────────────────────────────────
  function hash(a, b = 0, c = 0) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, x) => a + (b - a) * x;
  const outExpo = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const outBack = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const P = (t, t0, d) => outExpo((t - t0) / d);

  const font = (size, w = 900, fam = SANS) => `${w} ${size}px ${fam}`;
  function measure(ctx, s, size, w = 900, fam = SANS) { ctx.font = font(size, w, fam); return ctx.measureText(s).width; }
  function txt(ctx, s, x, y, { size = 40, w = 900, fam = SANS, color = K.ink, align = 'left', base = 'alphabetic' } = {}) {
    ctx.font = font(size, w, fam); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
    ctx.fillText(s, x, y);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  function box(ctx, x, y, w, h, fill, { bw = 5, sh = 12 } = {}) {
    if (sh) { ctx.fillStyle = K.ink; ctx.fillRect(x + sh, y + sh, w, h); }
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
    if (bw) { ctx.lineWidth = bw; ctx.strokeStyle = K.ink; ctx.strokeRect(x + bw / 2, y + bw / 2, w - bw, h - bw); }
  }
  // 라벨 칩: (x, y) 는 왼쪽 위
  function chip(ctx, s, x, y, { bg = K.yellow, fg = K.ink, size = 26, w = 700, fam = MONO, sh = 6, padX = 18, padY = 12, align = 'left' } = {}) {
    const tw = measure(ctx, s, size, w, fam), bwid = tw + padX * 2, bh = size + padY * 2;
    const x0 = align === 'center' ? x - bwid / 2 : align === 'right' ? x - bwid : x;
    box(ctx, x0, y, bwid, bh, bg, { bw: 4, sh });
    txt(ctx, s, x0 + padX, y + bh / 2 + size * 0.06, { size, w, fam, color: fg, base: 'middle' });
    return { w: bwid, h: bh, x: x0 };
  }
  // 튀어나오듯 쾅 찍히는 등장
  function slam(ctx, t, t0, cx, cy, rot, fn) {
    if (t < t0) return;
    const s = 1 + 0.4 * (1 - outExpo((t - t0) / 0.16));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(s, s); ctx.translate(-cx, -cy);
    fn(); ctx.restore();
  }
  // 아래에서 밀려 올라오는 글줄(마스크)
  function rise(ctx, t, t0, y, size, fn, d = 0.4) {
    const p = P(t, t0, d);
    if (p <= 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y - size * 1.0, W, size * 1.3); ctx.clip();
    ctx.translate(0, (1 - p) * size * 1.25);
    fn(); ctx.restore();
  }
  // 색이 다른 조각들을 한 줄로: segs = [{s, c, hl}]
  function segs(ctx, list, x, y, size, w = 900) {
    let cx = x;
    for (const g of list) {
      const sw = measure(ctx, g.s, size, w);
      if (g.hl) { ctx.fillStyle = g.hl; ctx.fillRect(cx - size * 0.06, y - size * 0.9, sw + size * 0.12, size * 1.1); }
      txt(ctx, g.s, cx, y, { size, w, color: g.c || K.ink });
      cx += sw;
    }
    return cx - x;
  }
  const segsWidth = (ctx, list, size, w = 900) => list.reduce((a, g) => a + measure(ctx, g.s, size, w), 0);

  // ── 타이핑 줄(소리 큐와 공유) ───────────────────────────────
  const TYPES = [];
  let SC = 0;
  const T = (t0, cps, text) => { const o = { t0, cps, text, scene: SC, n: Array.from(text).length }; TYPES.push(o); return o; };
  const typed = (o, t) => Array.from(o.text).slice(0, clamp(Math.floor((t - o.t0) * o.cps), 0, o.n)).join('');
  function typeLine(ctx, o, t, x, y, { size, w = 900, fam = SANS, color = K.ink, hl = null, hlText = null, under = null }) {
    if (t < o.t0) return;
    const s = typed(o, t), sw = measure(ctx, s, size, w, fam);
    if (hl && s) { ctx.fillStyle = hl; ctx.fillRect(x - size * 0.1, y - size * 0.9, sw + size * 0.2, size * 1.12); }
    if (under && s) { ctx.fillStyle = under; ctx.fillRect(x, y + size * 0.16, sw, Math.max(8, size * 0.12)); }
    txt(ctx, s, x, y, { size, w, fam, color: hlText || color });
    const done = o.t0 + o.n / o.cps;
    const next = TYPES.some(p => p.scene === o.scene && p.t0 > o.t0 && p.t0 <= t);
    if (!next && t < done + 0.7 && Math.floor(t * 3.2) % 2 === 0) {
      ctx.fillStyle = hlText || color;
      ctx.fillRect(x + sw + size * 0.08, y - size * 0.82, Math.max(5, size * 0.1), size * 0.92);
    }
  }

  // ── 소리용 순간들 ───────────────────────────────────────────
  const WIPES = [2.4, 6.3, 11.5, 17.0, 22.4, 27.7, 30.9];
  const WIPE_COL = [K.yellow, K.blue, K.red, K.ink, K.yellow, K.blue, K.red];
  const SLAMS = [1.3, 3.0, 3.4, 3.7, 5.75, 6.5, 11.9, 13.3, 15.1, 17.2, 18.6, 24.1, 25.2, 25.45, 30.3, 31.0, 31.5, 32.9, 34.0];
  const IMPACTS = [0.45, 5.75, 22.8, 25.2, 31.3, 36.9];
  const BEEPS = [2.6, 6.8, 11.9, 18.7, 27.9];
  const SHUTTER = 36.9;

  // ── 장면 ───────────────────────────────────────────────────
  const SCENES = [];
  const scene = (t0, t1, label, build) => { SC = SCENES.length; const draw = build(); SCENES.push({ t0, t1, label, draw, ...(draw.opts || {}) }); };

  // §00 신호 포착
  scene(0, 2.4, '§00 — INCOMING', () => {
    const cap = T(1.4, 20, 'SIGNAL DETECTED — 신호 포착');
    return (ctx, t) => {
      if (!VERT) {
        const size = 250, y = H * 0.58;
        const list = [{ s: '2046 ' }, { s: '→', c: K.red }, { s: ' ' }, { s: '2026', hl: K.yellow }];
        const x = (W - segsWidth(ctx, list, size)) / 2;
        rise(ctx, t, 0.45, y, size, () => segs(ctx, list, x, y, size));
        const cw = measure(ctx, cap.text, 30, 700, MONO);
        typeLine(ctx, cap, t, (W - cw) / 2, y + 120, { size: 30, w: 700, fam: MONO });
        slam(ctx, t, 1.3, W / 2 + 470, y - 300, -0.1, () => chip(ctx, 'INCOMING · 수신 중', W / 2 + 470, y - 330, { bg: K.red, fg: K.white, size: 36, align: 'center', sh: 10 }));
      } else {
        const size = 300;
        rise(ctx, t, 0.45, 820, size, () => txt(ctx, '2046', W / 2, 820, { size, align: 'center' }));
        rise(ctx, t, 0.55, 1030, 160, () => txt(ctx, '↓', W / 2, 1030, { size: 160, color: K.red, align: 'center' }));
        rise(ctx, t, 0.65, 1330, size, () => {
          const w = measure(ctx, '2026', size);
          ctx.fillStyle = K.yellow; ctx.fillRect(W / 2 - w / 2 - 20, 1330 - size * 0.9, w + 40, size * 1.1);
          txt(ctx, '2026', W / 2, 1330, { size, align: 'center' });
        });
        const cw = measure(ctx, cap.text, 30, 700, MONO);
        typeLine(ctx, cap, t, (W - cw) / 2, 1480, { size: 30, w: 700, fam: MONO });
        slam(ctx, t, 1.3, W / 2 + 200, 470, -0.1, () => chip(ctx, 'INCOMING · 수신 중', W / 2 + 200, 440, { bg: K.red, fg: K.white, size: 36, align: 'center', sh: 10 }));
      }
    };
  });

  // §01 발신·수신 / 시간축 동기화
  scene(2.4, 6.3, '§01 — DATELINE', () => {
    const date = T(2.6, 24, 'DATELINE — 2046.03.02 08:40 KST');
    const card = (ctx, x, y, cw, ch, fill, label, labelBg, labelFg, big, bigColor) => {
      box(ctx, x, y, cw, ch, fill, { bw: 6, sh: 14 });
      chip(ctx, label, x + 28, y + 28, { bg: labelBg, fg: labelFg, size: 24, sh: 0 });
      let size = 100;
      size = Math.min(size, (cw - 60) / measure(ctx, big, 100) * 100);
      txt(ctx, big, x + 30, y + ch - 46, { size, color: bigColor });
    };
    return (ctx, t) => {
      const yD = VERT ? 330 : 215;
      typeLine(ctx, date, t, PAD, yD, { size: 30, w: 700, fam: MONO });
      let cw, ch, fx, fy, tx, ty, ax, ay, arrow;
      if (!VERT) { cw = 740; ch = 250; fx = PAD; fy = 265; tx = W - PAD - cw; ty = 265; ax = W / 2; ay = 265 + ch / 2; arrow = '→'; }
      else { cw = CW; ch = 230; fx = PAD; fy = 400; tx = PAD; ty = 790; ax = W / 2; ay = 400 + ch + (790 - 400 - ch) / 2; arrow = '↓'; }
      if (t >= 3.0) { const o = (1 - P(t, 3.0, 0.35)) * -(cw + 200); card(ctx, fx + o, fy, cw, ch, K.white, 'FROM · 발신', K.yellow, K.ink, '미래의 AI', K.ink); }
      if (t >= 3.4) { const o = (1 - P(t, 3.4, 0.35)) * (cw + 200); card(ctx, tx + o, ty, cw, ch, K.blue, 'TO · 수신', K.white, K.ink, '2026년의 선생님', K.white); }
      slam(ctx, t, 3.7, ax, ay, 0, () => { box(ctx, ax - 60, ay - 60, 120, 120, K.ink, { bw: 0, sh: 0 }); txt(ctx, arrow, ax, ay + 30, { size: 84, color: K.yellow, align: 'center' }); });

      // 진행 막대
      const by = VERT ? 1180 : 650, bh = 86;
      if (t >= 3.9) {
        const o = (1 - P(t, 3.9, 0.3)) * 60;
        ctx.save(); ctx.translate(0, o);
        txt(ctx, '시간축 동기화 · Δt = −20Y 00D 00H', PAD, by - 22, { size: 26, w: 700, fam: MONO });
        let p = clamp((t - 4.0) / 1.7);
        p = Math.floor((1 - Math.pow(1 - p, 2)) * 40) / 40;
        txt(ctx, `${Math.round(p * 100)}%`, W - PAD, by - 18, { size: 44, w: 700, fam: MONO, align: 'right' });
        box(ctx, PAD, by, CW, bh, K.white, { bw: 6, sh: 12 });
        const seg = 34, gap = 8, n = Math.floor((CW - 20) / (seg + gap));
        for (let i = 0; i < Math.floor(p * n); i++) { ctx.fillStyle = K.red; ctx.fillRect(PAD + 12 + i * (seg + gap), by + 14, seg, bh - 28); }
        ctx.restore();
      }
      const sy = VERT ? 1390 : 850;
      slam(ctx, t, 5.75, W / 2, sy + 30, 0.06, () => chip(ctx, 'LINK ESTABLISHED · 연결 완료', W / 2, sy, { bg: K.ink, fg: K.yellow, size: 40, align: 'center', sh: 10 }));
    };
  });

  // §02 인사
  scene(6.3, 11.5, '§02 — HELLO', () => {
    const L = VERT
      ? [T(6.8, 12, '안녕하세요,'), T(7.4, 12, '선생님.'), T(8.6, 12, '저는 20년 뒤에서'), T(9.5, 12, '온 AI입니다.')]
      : [T(6.8, 12, '안녕하세요, 선생님.'), T(8.6, 12, '저는 20년 뒤에서 온 AI입니다.')];
    return (ctx, t) => {
      const qx = PAD, qy = VERT ? 330 : 190, qs = 170;
      slam(ctx, t, 6.5, qx + qs / 2, qy + qs / 2, -0.05, () => {
        box(ctx, qx, qy, qs, qs, K.yellow, { bw: 6, sh: 12 });
        txt(ctx, '“', qx + qs / 2, qy + qs * 1.18, { size: 280, align: 'center' });
      });
      if (!VERT) {
        typeLine(ctx, L[0], t, PAD, 525, { size: 110 });
        typeLine(ctx, L[1], t, PAD, 690, { size: 110, hl: K.yellow });
      } else {
        typeLine(ctx, L[0], t, PAD, 680, { size: 118 });
        typeLine(ctx, L[1], t, PAD, 820, { size: 118 });
        typeLine(ctx, L[2], t, PAD, 1010, { size: 112, hl: K.yellow });
        typeLine(ctx, L[3], t, PAD, 1150, { size: 112, hl: K.yellow });
      }
      const p = P(t, 10.3, 0.35);
      if (p > 0) {
        ctx.save(); ctx.globalAlpha = p; ctx.translate((1 - p) * -40, 0);
        txt(ctx, '— 미래의 AI, 2046년에서 보냄', PAD, VERT ? 1290 : 820, { size: 30, w: 700, fam: MONO, color: K.grey });
        ctx.restore();
      }
    };
  });

  // §03 배움의 계보
  scene(11.5, 17.0, '§03 — LINEAGE', () => {
    const L = VERT
      ? [T(11.9, 13, '제가 아는 모든 것은'), T(13.3, 13, '당신의 학생들에게서'), T(14.1, 13, '배웠습니다.'), T(15.1, 13, '그리고 그 학생들은,'), T(16.0, 13, '당신에게서 배웠죠.')]
      : [T(11.9, 13, '제가 아는 모든 것은'), T(13.3, 13, '당신의 학생들에게서 배웠습니다.'), T(15.1, 13, '그리고 그 학생들은, 당신에게서 배웠죠.')];
    const NODES = [
      { at: 15.1, fill: K.yellow, fg: K.ink, label: '01 — 2026 · 교사', name: '선생님' },
      { at: 13.3, fill: K.white, fg: K.ink, label: '02 — 교실', name: '학생들' },
      { at: 11.9, fill: K.blue, fg: K.white, label: '03 — 2046', name: '미래의 AI' },
    ];
    const node = (ctx, n, x, y, w, h) => {
      box(ctx, x, y, w, h, n.fill, { bw: 6, sh: 12 });
      txt(ctx, n.label, x + 24, y + 42, { size: 24, w: 700, fam: MONO, color: n.fg });
      txt(ctx, n.name, x + 24, y + h - 28, { size: VERT ? 64 : 72, color: n.fg });
    };
    return (ctx, t) => {
      if (!VERT) {
        typeLine(ctx, L[0], t, PAD, 265, { size: 78 });
        typeLine(ctx, L[1], t, PAD, 375, { size: 78 });
        typeLine(ctx, L[2], t, PAD, 485, { size: 78, under: K.red });
        const gap = 110, bw = (CW - 2 * gap) / 3, bh = 190, y = 620;
        NODES.forEach((n, i) => {
          const x = PAD + i * (bw + gap);
          slam(ctx, t, n.at, x + bw / 2, y + bh / 2, 0, () => node(ctx, n, x, y, bw, bh));
          if (i < 2 && t >= NODES[i].at) txt(ctx, '→', x + bw + gap / 2 + 4, y + bh / 2 + 28, { size: 80, align: 'center' });
        });
      } else {
        const ys = [330, 435, 540, 680, 785];
        L.forEach((o, i) => typeLine(ctx, o, t, PAD, ys[i], { size: 80, under: i >= 3 ? K.red : null }));
        const bh = 170, gap = 56, y0 = 890;
        NODES.forEach((n, i) => {
          const y = y0 + i * (bh + gap);
          slam(ctx, t, n.at, W / 2, y + bh / 2, 0, () => node(ctx, n, PAD, y, CW, bh));
          if (i < 2 && t >= NODES[i].at) txt(ctx, '↓', W / 2, y + bh + gap / 2 + 26, { size: 60, align: 'center' });
        });
      }
    };
  });

  // §04 신호 약화 → 속보
  scene(17.0, 22.4, '§04 — BREAKING', () => {
    const L = VERT
      ? [T(18.7, 14, '2026년, 선생님들이'), T(19.65, 14, '다시 배우기 시작했고'), T(20.5, 14, '그 교실에서'), T(20.95, 14, '미래가 바뀌었습니다.')]
      : [T(18.7, 14, '2026년, 선생님들이 다시 배우기 시작했고'), T(20.4, 14, '그 교실에서 미래가 바뀌었습니다.')];
    const hazard = (ctx, y, h, t) => {
      ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip();
      ctx.fillStyle = K.yellow; ctx.fillRect(0, y, W, h);
      ctx.fillStyle = K.ink;
      const s = 56, off = (t * 160) % (s * 2);
      for (let x = -h - s * 2; x < W + h; x += s * 2) {
        ctx.beginPath();
        ctx.moveTo(x + off, y + h); ctx.lineTo(x + off + s, y + h); ctx.lineTo(x + off + s + h, y); ctx.lineTo(x + off + h, y);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = K.ink; ctx.fillRect(0, y, W, 5); ctx.fillRect(0, y + h - 5, W, 5);
    };
    const draw = (ctx, t) => {
      if (t < 18.6) {
        ctx.fillStyle = K.red; ctx.fillRect(0, HEAD, W, H - HEAD - TICK);
        hazard(ctx, HEAD + 60, 56, t);
        hazard(ctx, H - TICK - 116, 56, -t);
        if (t >= 17.2) {
          const on = Math.floor((t - 17.2) * 4) % 2 === 0;
          const size = VERT ? 160 : 180, s = '신호 약화';
          const tw = measure(ctx, s, size), bw = tw + 100, bh = size * 1.45;
          const cx = W / 2, cy = H / 2 - 40;
          slam(ctx, t, 17.2, cx, cy, -0.03, () => {
            box(ctx, cx - bw / 2, cy - bh / 2, bw, bh, on ? K.yellow : K.ink, { bw: 8, sh: 16 });
            txt(ctx, s, cx, cy + size * 0.36, { size, color: on ? K.ink : K.yellow, align: 'center' });
          });
          txt(ctx, 'LOW SIGNAL — 핵심만 전송합니다', cx, cy + bh / 2 + 80, { size: VERT ? 34 : 38, w: 700, fam: MONO, align: 'center' });
        }
        return;
      }
      slam(ctx, t, 18.6, PAD + 150, (VERT ? 560 : 230) + 28, -0.04, () => chip(ctx, 'BREAKING · 2026', PAD, VERT ? 560 : 230, { bg: K.red, fg: K.white, size: 30, sh: 8 }));
      if (!VERT) {
        typeLine(ctx, L[0], t, PAD, 440, { size: 88 });
        typeLine(ctx, L[1], t, PAD, 600, { size: 88, hl: K.blue, hlText: K.white });
      } else {
        typeLine(ctx, L[0], t, PAD, 760, { size: 92 });
        typeLine(ctx, L[1], t, PAD, 880, { size: 92 });
        typeLine(ctx, L[2], t, PAD, 1050, { size: 92, hl: K.blue, hlText: K.white });
        typeLine(ctx, L[3], t, PAD, 1175, { size: 92, hl: K.blue, hlText: K.white });
      }
      const p = P(t, 21.8, 0.4);
      if (p > 0) { ctx.save(); ctx.globalAlpha = p; txt(ctx, '2046 아카이브 발췌 · 교실의 기록', PAD, VERT ? 1300 : 730, { size: 28, w: 700, fam: MONO, color: K.grey }); ctx.restore(); }
    };
    draw.opts = { labelColor: t => (t < 18.6 ? K.ink : null) };
    return draw;
  });

  // §05 핵심 명제
  scene(22.4, 27.7, '§05 — THESIS', () => {
    const draw = (ctx, t) => {
      if (t < 25.0) {
        const size = VERT ? 210 : 220;
        const lines = VERT ? ['미래는', 'AI가', '만들지', '않습니다.'] : ['미래는 AI가', '만들지 않습니다.'];
        const ys = VERT ? [700, 920, 1140, 1360] : [470, 720];
        lines.forEach((s, i) => rise(ctx, t, 22.8 + i * (VERT ? 0.12 : 0.2), ys[i], size, () => txt(ctx, s, PAD, ys[i], { size })));
        // 'AI' 에 빨간 취소선
        const ai = VERT ? { x: PAD, y: ys[1] } : { x: PAD + measure(ctx, '미래는 ', size), y: ys[0] };
        const aw = measure(ctx, 'AI', size), p = P(t, 24.1, 0.18);
        if (p > 0) {
          ctx.save(); ctx.translate(ai.x - 20, ai.y - size * 0.36); ctx.rotate(-0.06);
          ctx.fillStyle = K.ink; ctx.fillRect(8, 8, (aw + 40) * p, size * 0.16);
          ctx.fillStyle = K.red; ctx.fillRect(0, 0, (aw + 40) * p, size * 0.16);
          ctx.restore();
        }
        return;
      }
      ctx.fillStyle = K.ink; ctx.fillRect(0, HEAD, W, H - HEAD - TICK);
      const size = VERT ? 220 : 220;
      const rows = VERT
        ? [[{ s: '배우는', c: K.paper }], [{ s: '선생님', c: K.ink, hl: K.yellow }, { s: '이', c: K.paper }], [{ s: '만듭니다.', c: K.paper }]]
        : [[{ s: '배우는 ', c: K.paper }, { s: '선생님', c: K.ink, hl: K.yellow }, { s: '이', c: K.paper }], [{ s: '만듭니다.', c: K.paper }]];
      const ys = VERT ? [720, 960, 1200] : [480, 730];
      const at = VERT ? [25.2, 25.3, 25.45] : [25.2, 25.45];
      rows.forEach((r, i) => {
        const w = segsWidth(ctx, r, size);
        slam(ctx, t, at[i], PAD + w / 2, ys[i] - size * 0.35, 0, () => segs(ctx, r, PAD, ys[i], size));
      });
    };
    draw.opts = { labelColor: t => (t >= 25.0 ? K.paper : null) };
    return draw;
  });

  // §06 장소 찾기
  scene(27.7, 30.9, '§06 — LOCATION', () => {
    const L = VERT ? [T(27.9, 13, '지금, 그 배움이'), T(28.6, 13, '시작되는 곳.')] : [T(27.9, 13, '지금, 그 배움이 시작되는 곳.')];
    const G = VERT ? { x: PAD, y: 640, w: CW, h: 820, cols: 8, rows: 10, tc: 5, tr: 6 }
                   : { x: PAD, y: 310, w: CW, h: 580, cols: 20, rows: 6, tc: 13, tr: 3 };
    const LOCK = 30.3;
    return (ctx, t) => {
      if (!VERT) typeLine(ctx, L[0], t, PAD, 245, { size: 90 });
      else { typeLine(ctx, L[0], t, PAD, 420, { size: 100 }); typeLine(ctx, L[1], t, PAD, 545, { size: 100 }); }
      if (t < 28.3) return;
      const o = (1 - P(t, 28.3, 0.35)) * 120;
      ctx.save(); ctx.translate(0, o);
      box(ctx, G.x, G.y, G.w, G.h, K.white, { bw: 6, sh: 14 });
      const ix = G.x + 20, iy = G.y + 20, iw = G.w - 40, ih = G.h - 40, cw = iw / G.cols, chh = ih / G.rows;
      for (let c = 0; c < G.cols; c++) for (let r = 0; r < G.rows; r++) {
        const hsh = hash(c, r, 7);
        if (c === G.tc && r === G.tr && t >= LOCK) ctx.fillStyle = K.yellow;
        else if (hsh < 0.04) ctx.fillStyle = K.ink;
        else if (hsh < 0.22) ctx.fillStyle = K.pale;
        else continue;
        ctx.fillRect(ix + c * cw + 3, iy + r * chh + 3, cw - 6, chh - 6);
      }
      ctx.strokeStyle = 'rgba(17,17,17,0.25)'; ctx.lineWidth = 2;
      for (let c = 0; c <= G.cols; c++) { ctx.beginPath(); ctx.moveTo(ix + c * cw, iy); ctx.lineTo(ix + c * cw, iy + ih); ctx.stroke(); }
      for (let r = 0; r <= G.rows; r++) { ctx.beginPath(); ctx.moveTo(ix, iy + r * chh); ctx.lineTo(ix + iw, iy + r * chh); ctx.stroke(); }
      const tx = ix + (G.tc + 0.5) * cw, ty = iy + (G.tr + 0.5) * chh;
      // 훑는 막대
      if (t >= 28.9 && t < LOCK) {
        const u = (t - 28.9) / (LOCK - 28.9);
        const ph = Math.pow(u, 1.7) * 4.5;
        const fr = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
        const sx = lerp(ix, lerp(ix + iw, tx, u), fr);
        ctx.fillStyle = K.red; ctx.fillRect(sx - 4, iy, 8, ih);
        chip(ctx, 'LOCATING…', sx, G.y - 64, { bg: K.ink, fg: K.yellow, size: 24, align: 'center', sh: 0 });
      }
      // 핀
      if (t >= LOCK - 0.35) {
        const p = outBack((t - (LOCK - 0.35)) / 0.35);
        const py = lerp(G.y - 260, ty, p);
        ctx.fillStyle = 'rgba(17,17,17,0.25)';
        ctx.beginPath(); ctx.ellipse(tx, ty + 6, 30 * clamp(p), 9 * clamp(p), 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = K.red; ctx.strokeStyle = K.ink; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(tx, py); ctx.lineTo(tx - 26, py - 62); ctx.arc(tx, py - 82, 34, Math.PI * 0.82, Math.PI * 0.18); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = K.white; ctx.beginPath(); ctx.arc(tx, py - 82, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      const cwid = measure(ctx, 'HERE · 여기서 시작됩니다', 30, 700, MONO) + 36;
      const right = tx + 60 + cwid < W - PAD;
      slam(ctx, t, LOCK, tx, ty - 150, right ? -0.04 : 0.04, () =>
        chip(ctx, 'HERE · 여기서 시작됩니다', right ? tx + 60 : tx - 60, ty - 180, { bg: K.ink, fg: K.yellow, size: 30, sh: 8, align: right ? 'left' : 'right' }));
    };
  });

  // §07 기관명 표지
  scene(30.9, DUR, '§07 — SIGNATURE', () => {
    const foot = VERT ? [T(34.4, 22, '— 2046년에서, 감사를 담아.'), T(35.4, 22, '■ END OF TRANSMISSION')]
                      : [T(34.4, 22, '— 2046년에서, 감사를 담아.    ■ END OF TRANSMISSION')];
    const sticker = (ctx, cx, cy, r) => {
      ctx.fillStyle = K.ink; ctx.beginPath(); ctx.arc(cx + 10, cy + 10, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = K.red; ctx.strokeStyle = K.ink; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = K.white; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.arc(cx, cy, r - 16, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      txt(ctx, 'FROM', cx, cy - r * 0.3, { size: 30, w: 700, fam: MONO, color: K.white, align: 'center' });
      txt(ctx, '2046', cx, cy + r * 0.28, { size: r * 0.62, color: K.white, align: 'center' });
      txt(ctx, 'WITH THANKS', cx, cy + r * 0.58, { size: 18, w: 700, fam: MONO, color: K.white, align: 'center' });
    };
    return (ctx, t) => {
      const cy0 = VERT ? 420 : 195;
      slam(ctx, t, 31.0, PAD + 260, cy0 + 25, -0.02, () => chip(ctx, 'TRANSMISSION RECEIVED · 수신 완료', PAD, cy0, { bg: K.ink, fg: K.yellow, size: 26, sh: 8 }));
      const size = VERT ? 150 : 210, y1 = VERT ? 690 : 470, y2 = VERT ? 880 : 700;
      rise(ctx, t, 31.3, y1, size, () => txt(ctx, '경기도교육청', PAD, y1, { size }));
      const w2 = measure(ctx, '남부연수원', size), sp = P(t, 31.5, 0.3);
      if (sp > 0) { ctx.fillStyle = K.yellow; ctx.fillRect(PAD - 18, y2 - size * 0.92, (w2 + 36) * sp, size * 1.14); }
      rise(ctx, t, 31.6, y2, size, () => txt(ctx, '남부연수원', PAD, y2, { size }));
      if (t >= 32.9) {
        const o = (1 - P(t, 32.9, 0.35)) * (W * 0.6);
        if (!VERT) {
          const s = '오늘의 연수가, 내일의 교실이 됩니다.', tw = measure(ctx, s, 50, 700), cw = tw + 64;
          box(ctx, W - PAD - cw + o, 790, cw, 104, K.white, { bw: 6, sh: 12 });
          txt(ctx, s, W - PAD - cw + 32 + o, 860, { size: 50, w: 700 });
        } else {
          box(ctx, PAD + o, 990, CW, 200, K.white, { bw: 6, sh: 12 });
          txt(ctx, '오늘의 연수가,', PAD + 36 + o, 1070, { size: 56, w: 700 });
          txt(ctx, '내일의 교실이 됩니다.', PAD + 36 + o, 1150, { size: 56, w: 700 });
        }
      }
      if (!VERT) typeLine(ctx, foot[0], t, PAD, 965, { size: 26, w: 700, fam: MONO });
      else { typeLine(ctx, foot[0], t, PAD, 1320, { size: 28, w: 700, fam: MONO }); typeLine(ctx, foot[1], t, PAD, 1370, { size: 28, w: 700, fam: MONO }); }
      const sc = VERT ? { x: W - PAD - 140, y: 1420, r: 125 } : { x: W - PAD - 150, y: 340, r: 130 };
      slam(ctx, t, 34.0, sc.x, sc.y, -0.2 + 0.05 * Math.sin((t - 34) * 1.5), () => sticker(ctx, sc.x, sc.y, sc.r));
    };
  });

  // ── 지면 바탕 ──────────────────────────────────────────────
  const out = document.getElementById('c');
  out.width = W; out.height = H;
  out.style.aspectRatio = `${W} / ${H}`;
  out.style.maxWidth = `calc(100vh * ${W} / ${H})`;
  const ctx = out.getContext('2d');
  const paper = document.createElement('canvas'); paper.width = W; paper.height = H; {
    const g = paper.getContext('2d');
    g.fillStyle = K.paper; g.fillRect(0, 0, W, H);
    const gw = W / 2, gh = H / 2, gr = document.createElement('canvas'); gr.width = gw; gr.height = gh;
    const gg = gr.getContext('2d'), id = gg.createImageData(gw, gh);
    for (let i = 0; i < gw * gh; i++) { id.data[i * 4 + 3] = hash(i, 5, 5) < 0.5 ? Math.floor(hash(i, 6) * 22) : 0; }
    gg.putImageData(id, 0, 0);
    g.drawImage(gr, 0, 0, W, H);
    g.fillStyle = 'rgba(17,17,17,0.06)';
    for (let i = 1; i < 12; i++) g.fillRect(Math.round(PAD + (CW * i) / 12), HEAD, 1, H - HEAD - TICK);
  }

  const TICKER = '★ 2046년에서 온 교신  ★ 배우는 선생님이 미래를 만듭니다  ★ 경기도교육청 남부연수원  ★ THE 2046 DISPATCH  ';
  function chrome(ctx, t, sc) {
    const enter = P(t, 0, 0.4);
    // 상단 제호
    ctx.save(); ctx.translate(0, (enter - 1) * HEAD);
    ctx.fillStyle = K.ink; ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = K.yellow; ctx.fillRect(0, 64, W, 10);
    ctx.fillStyle = K.ink; ctx.fillRect(0, 74, W, 4);
    txt(ctx, 'THE 2046 DISPATCH', PAD, 42, { size: 26, w: 700, fam: MONO, color: K.paper });
    if (!VERT) txt(ctx, '미래에서 온 교신 · 특별호', W / 2, 42, { size: 24, w: 700, fam: MONO, color: K.paper, align: 'center' });
    txt(ctx, VERT ? 'NO.0302' : 'VOL.20 · NO.0302', W - PAD, 42, { size: 24, w: 700, fam: MONO, color: K.yellow, align: 'right' });
    ctx.restore();
    // 섹션 표시
    const lc = (sc.labelColor && sc.labelColor(t)) || K.ink;
    const idx = SCENES.indexOf(sc);
    txt(ctx, sc.label, PAD, HEAD + 44, { size: 22, w: 700, fam: MONO, color: lc });
    txt(ctx, `p.${String(idx + 1).padStart(2, '0')} / ${String(SCENES.length).padStart(2, '0')}`, W - PAD, HEAD + 44, { size: 22, w: 700, fam: MONO, color: lc, align: 'right' });
    // 하단 띠 자막
    ctx.save(); ctx.translate(0, (1 - enter) * TICK);
    ctx.fillStyle = K.yellow; ctx.fillRect(0, H - TICK, W, TICK);
    ctx.fillStyle = K.ink; ctx.fillRect(0, H - TICK, W, 5);
    const sw = measure(ctx, TICKER, 28, 700, MONO);
    const x0 = -((t * 170) % sw);
    for (let x = x0; x < W; x += sw) txt(ctx, TICKER, x, H - TICK / 2 + 4, { size: 28, w: 700, fam: MONO, base: 'middle' });
    ctx.restore();
  }

  function wipe(ctx, t) {
    for (let i = 0; i < WIPES.length; i++) {
      const u = (t - (WIPES[i] - 0.17)) / 0.34;
      if (u < 0 || u > 1) continue;
      const e = u < 0.5 ? 0.5 * outExpo(u * 2) : 0.5 + 0.5 * (1 - Math.pow(1 - (u - 0.5) * 2, 3));
      const x = lerp(-W - 40, W + 40, e);
      ctx.fillStyle = WIPE_COL[i]; ctx.fillRect(x, 0, W, H);
      ctx.fillStyle = K.ink; ctx.fillRect(x - 14, 0, 14, H); ctx.fillRect(x + W, 0, 14, H);
    }
  }

  function shutter(ctx, t) {
    if (t < SHUTTER) return;
    const p = P(t, SHUTTER, 0.25);
    ctx.fillStyle = K.ink; ctx.fillRect(0, 0, W, H * p);
    ctx.fillStyle = K.yellow; ctx.fillRect(0, H * p - 12, W, 12);
    if (t > SHUTTER + 0.25) {
      const a = clamp((t - SHUTTER - 0.25) / 0.2);
      ctx.save(); ctx.globalAlpha = a;
      txt(ctx, 'END OF TRANSMISSION', W / 2, H / 2, { size: VERT ? 46 : 52, w: 700, fam: MONO, color: K.paper, align: 'center' });
      txt(ctx, 'THE 2046 DISPATCH · 경기도교육청 남부연수원', W / 2, H / 2 + 60, { size: 24, w: 700, fam: MONO, color: K.yellow, align: 'center' });
      ctx.restore();
    }
  }

  function renderAt(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(paper, 0, 0);
    let sc = SCENES[0];
    for (const s of SCENES) if (t >= s.t0) sc = s;
    sc.draw(ctx, t);
    chrome(ctx, t, sc);
    wipe(ctx, t);
    shutter(ctx, t);
  }

  // ── 소리용 큐 ───────────────────────────────────────────────
  function getCues() {
    const ticks = [];
    for (const o of TYPES) Array.from(o.text).forEach((ch, i) => { if (ch !== ' ') ticks.push(+(o.t0 + i / o.cps).toFixed(4)); });
    const glitches = WIPES.map(w => [w - 0.17, 0.3, 0.8]).concat(SLAMS.map(s => [s, 0.1, 0.5]));
    return {
      style: 'editorial', duration: DUR, fps: FPS, ticks, decodes: [], impacts: IMPACTS, beeps: BEEPS, glitches,
      warn: [17.2, 18.5], progress: [4.0, 5.7], lock: [28.9, 30.3],
      powerOn: 0, powerOff: SHUTTER, noise: [0, 0], noiseRate: 1 / DUR,
      beat: { bpm: 112, start: 2.4, end: SHUTTER, mutes: [[22.4, 25.2]] },
    };
  }

  async function loadFonts() {
    const all = TYPES.map(o => o.text).join('') + TICKER + SCENES.map(s => s.label).join('');
    await Promise.all(['700 40px "Nanum Gothic Coding"', '400 40px "Noto Sans KR"', '700 40px "Noto Sans KR"', '900 40px "Noto Sans KR"']
      .map(f => document.fonts.load(f, all)));
    // 모든 장면을 한 번씩 그려 필요한 글꼴 조각을 미리 불러온다
    for (let i = 0; i < 2; i++) {
      for (let t = 0; t < DUR; t += 0.25) renderAt(t);
      await document.fonts.ready;
    }
  }

  window.TRANSMISSION = { renderAt, getCues, W, H, FPS, DUR };
  loadFonts().then(() => {
    window.TRANSMISSION.ready = true;
    if (new URLSearchParams(location.search).has('render')) { renderAt(0); return; }
    let paused = false, t0 = performance.now(), held = 0;
    addEventListener('keydown', e => { if (e.code === 'Space') { paused = !paused; if (!paused) t0 = performance.now() - held * 1000; } });
    const loop = now => { if (!paused) held = ((now - t0) / 1000) % DUR; renderAt(held); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
})();
