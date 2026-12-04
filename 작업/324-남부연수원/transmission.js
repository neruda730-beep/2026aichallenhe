// 2046 교신 — 미래 AI가 2026년의 선생님에게 보내는 메시지
// 모든 장면은 시간 t(초)만으로 결정됩니다. renderAt(t) 는 같은 t 에 언제나 같은 그림을 그립니다.
(() => {
  const VERT = new URLSearchParams(location.search).get('fmt') === '9x16';
  const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080, FPS = 30, DUR = 38.4;
  const MONO = '"Nanum Gothic Coding", monospace';
  const SANS = '"Noto Sans KR", sans-serif';
  const C = {
    cyan: '#7ff6ff', white: '#eafcff', dim: 'rgba(150,225,255,0.62)',
    amber: '#ffb347', gold: '#ffd98a', red: '#ff3b6b', blue: '#2fd8ff',
  };

  // ── 결정적 난수 ────────────────────────────────────────────
  function hash(a, b = 0, c = 0) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
  const lerp = (a, b, x) => a + (b - a) * x;

  const SCRAMBLE = '01#%&@$*<>/=+ABCDEF가각간감강개거건경고공과교구국그기나남내노누다대도동두라로리마만모무문미바배보부사새서선성소수시신아안야어여연오와요우원유은이인자장저전정조주지차천초카타토파평하학한해행현호화회';

  // ── 장면 요소 ──────────────────────────────────────────────
  // k: decode(난수→글자로 풀림) / type(타자) / big(큰 문장, 풀림) / fade / warn / progress / lock / rule / blink
  const ITEMS_H = [
    // S0 — 잡음 속 신호 포착
    { k: 'blink', t0: 0.45, t1: 1.25, text: 'NO SIGNAL', font: MONO, w: 700, size: 40, color: C.dim, y: 545 },
    { k: 'decode', t0: 1.3, dur: 0.6, t1: 2.4, text: 'SIGNAL DETECTED', font: MONO, w: 700, size: 46, color: C.cyan, y: 545 },

    // S1 — 발신 정보, 시간축 동기화
    { k: 'decode', t0: 2.6, dur: 0.9, t1: 6.3, text: '수신 중 · 발신 시각 2046.03.02 08:40 KST', font: MONO, w: 400, size: 34, color: C.dim, y: 400 },
    { k: 'decode', t0: 3.2, dur: 0.9, t1: 6.3, text: '발신: 미래의 AI  →  수신: 2026년의 선생님', font: MONO, w: 700, size: 46, color: C.cyan, y: 485 },
    { k: 'progress', t0: 3.9, t1: 6.3, f0: 4.0, f1: 5.7, y: 610 },
    { k: 'decode', t0: 5.75, dur: 0.35, t1: 6.3, text: 'TEMPORAL LINK ESTABLISHED', font: MONO, w: 700, size: 40, color: C.white, y: 720 },

    // S2 — 인사
    { k: 'type', t0: 6.8, cps: 12, t1: 11.5, text: '안녕하세요, 선생님.', font: MONO, w: 700, size: 66, color: C.white, y: 480 },
    { k: 'type', t0: 8.6, cps: 12, t1: 11.5, text: '저는 20년 뒤에서 온 AI입니다.', font: MONO, w: 700, size: 66, color: C.cyan, y: 600 },

    // S3 — 배움의 계보
    { k: 'type', t0: 11.9, cps: 13, t1: 17.0, text: '제가 아는 모든 것은', font: MONO, w: 700, size: 60, color: C.white, y: 420 },
    { k: 'type', t0: 13.3, cps: 13, t1: 17.0, text: '당신의 학생들에게서 배웠습니다.', font: MONO, w: 700, size: 60, color: C.white, y: 530 },
    { k: 'type', t0: 15.1, cps: 13, t1: 17.0, text: '그리고 그 학생들은, 당신에게서 배웠죠.', font: MONO, w: 700, size: 60, color: C.gold, y: 660 },

    // S4 — 신호 약화, 핵심 전송
    { k: 'warn', t0: 17.2, t1: 18.5, text: '[ ! ]  신호 약화 · 핵심만 전송합니다', font: MONO, w: 700, size: 42, color: C.amber, y: 545 },
    { k: 'type', t0: 18.7, cps: 14, t1: 22.4, text: '2026년, 선생님들이 다시 배우기 시작했고', font: MONO, w: 700, size: 58, color: C.white, y: 480 },
    { k: 'type', t0: 20.4, cps: 14, t1: 22.4, text: '그 교실에서 미래가 바뀌었습니다.', font: MONO, w: 700, size: 58, color: C.cyan, y: 600 },

    // S5 — 핵심 문장
    { k: 'big', t0: 22.8, dur: 0.7, t1: 25.0, text: '미래는 AI가 만들지 않습니다.', font: SANS, w: 900, size: 104, color: C.white, y: 575, glow: 'rgba(127,246,255,0.55)' },
    { k: 'big', t0: 25.2, dur: 0.6, t1: 27.7, text: '배우는 선생님이 만듭니다.', font: SANS, w: 900, size: 122, color: C.gold, y: 580, glow: 'rgba(255,200,110,0.75)' },

    // S6 — 좌표 고정
    { k: 'type', t0: 27.9, cps: 13, t1: 30.9, text: '지금, 그 배움이 시작되는 곳.', font: MONO, w: 700, size: 56, color: C.white, y: 330 },
    { k: 'lock', t0: 28.9, t1: 30.9, lockAt: 30.3, cx: W / 2, cy: 650 },

    // S7 — 수신 완료 / 기관명
    { k: 'decode', t0: 31.0, dur: 0.4, t1: 36.9, text: 'TRANSMISSION RECEIVED · 수신 완료', font: MONO, w: 400, size: 30, color: C.dim, y: 370 },
    { k: 'big', t0: 31.3, dur: 1.0, t1: 36.9, text: '경기도교육청 남부연수원', font: SANS, w: 900, size: 128, color: C.white, y: 545, glow: 'rgba(127,246,255,0.6)' },
    { k: 'rule', t0: 32.2, t1: 36.9, grow: 0.6, y: 610, width: 980 },
    { k: 'fade', t0: 32.9, dur: 0.8, t1: 36.9, text: '오늘의 연수가, 내일의 교실이 됩니다.', font: SANS, w: 400, size: 50, color: C.cyan, y: 705 },
    { k: 'type', t0: 34.4, cps: 22, t1: 36.9, text: '— 2046년에서, 감사를 담아.    ■ END OF TRANSMISSION', font: MONO, w: 400, size: 26, color: C.dim, y: 865 },
  ];

  // 세로형(9:16) — 같은 시간표, 줄만 나눠 다시 배치
  const T = (t0, cps, t1, text, size, color, y) => ({ k: 'type', t0, cps, t1, text, font: MONO, w: 700, size, color, y });
  const D = (t0, dur, t1, text, size, color, y, w = 700) => ({ k: 'decode', t0, dur, t1, text, font: MONO, w, size, color, y });
  const B = (t0, dur, t1, text, size, color, y, glow) => ({ k: 'big', t0, dur, t1, text, font: SANS, w: 900, size, color, y, glow });
  const GLOW_C = 'rgba(127,246,255,0.55)', GLOW_G = 'rgba(255,200,110,0.75)';
  const ITEMS_V = [
    { k: 'blink', t0: 0.45, t1: 1.25, text: 'NO SIGNAL', font: MONO, w: 700, size: 42, color: C.dim, y: 960 },
    D(1.3, 0.6, 2.4, 'SIGNAL DETECTED', 48, C.cyan, 960),

    D(2.6, 0.6, 6.3, '수신 중 · 발신 시각', 34, C.dim, 600, 400),
    D(2.8, 0.7, 6.3, '2046.03.02 08:40 KST', 34, C.dim, 652, 400),
    D(3.2, 0.6, 6.3, '발신: 미래의 AI', 52, C.cyan, 790),
    D(3.45, 0.2, 6.3, '↓', 44, C.dim, 868),
    D(3.6, 0.7, 6.3, '수신: 2026년의 선생님', 52, C.cyan, 950),
    { k: 'progress', t0: 3.9, t1: 6.3, f0: 4.0, f1: 5.7, y: 1110, bw: 780 },
    D(5.75, 0.35, 6.3, 'TEMPORAL LINK ESTABLISHED', 38, C.white, 1245),

    T(6.8, 12, 11.5, '안녕하세요, 선생님.', 64, C.white, 840),
    T(8.6, 12, 11.5, '저는 20년 뒤에서 온', 64, C.cyan, 980),
    T(9.7, 12, 11.5, 'AI입니다.', 64, C.cyan, 1090),

    T(11.9, 13, 17.0, '제가 아는 모든 것은', 60, C.white, 790),
    T(13.3, 13, 17.0, '당신의 학생들에게서', 60, C.white, 895),
    T(14.1, 13, 17.0, '배웠습니다.', 60, C.white, 1000),
    T(15.1, 13, 17.0, '그리고 그 학생들은,', 60, C.gold, 1150),
    T(16.0, 13, 17.0, '당신에게서 배웠죠.', 60, C.gold, 1255),

    { k: 'warn', t0: 17.2, t1: 18.5, text: '[ ! ]  신호 약화 · 핵심만 전송합니다', font: MONO, w: 700, size: 36, color: C.amber, y: 960 },
    T(18.7, 14, 22.4, '2026년, 선생님들이', 60, C.white, 800),
    T(19.65, 14, 22.4, '다시 배우기 시작했고', 60, C.white, 905),
    T(20.5, 14, 22.4, '그 교실에서', 60, C.cyan, 1060),
    T(20.95, 14, 22.4, '미래가 바뀌었습니다.', 60, C.cyan, 1165),

    B(22.8, 0.5, 25.0, '미래는', 140, C.white, 830, GLOW_C),
    B(22.95, 0.6, 25.0, 'AI가 만들지', 140, C.white, 1000, GLOW_C),
    B(23.1, 0.6, 25.0, '않습니다.', 140, C.white, 1170, GLOW_C),
    B(25.2, 0.45, 27.7, '배우는', 160, C.gold, 800, GLOW_G),
    B(25.3, 0.5, 27.7, '선생님이', 160, C.gold, 990, GLOW_G),
    B(25.4, 0.5, 27.7, '만듭니다.', 160, C.gold, 1180, GLOW_G),

    T(27.9, 13, 30.9, '지금, 그 배움이', 60, C.white, 610),
    T(28.6, 13, 30.9, '시작되는 곳.', 60, C.white, 715),
    { k: 'lock', t0: 28.9, t1: 30.9, lockAt: 30.3, cx: W / 2, cy: 1060, r0: 380, labelDy: 220 },

    D(31.0, 0.4, 36.9, 'TRANSMISSION RECEIVED · 수신 완료', 30, C.dim, 700, 400),
    B(31.3, 0.8, 36.9, '경기도교육청', 140, C.white, 880, 'rgba(127,246,255,0.6)'),
    B(31.45, 0.8, 36.9, '남부연수원', 140, C.white, 1050, 'rgba(127,246,255,0.6)'),
    { k: 'rule', t0: 32.2, t1: 36.9, grow: 0.6, y: 1110, width: 780 },
    { k: 'fade', t0: 32.9, dur: 0.8, t1: 36.9, text: '오늘의 연수가,', font: SANS, w: 400, size: 54, color: C.cyan, y: 1225 },
    { k: 'fade', t0: 33.1, dur: 0.8, t1: 36.9, text: '내일의 교실이 됩니다.', font: SANS, w: 400, size: 54, color: C.cyan, y: 1300 },
    { k: 'type', t0: 34.4, cps: 22, t1: 36.9, text: '— 2046년에서, 감사를 담아.', font: MONO, w: 400, size: 28, color: C.dim, y: 1430 },
    { k: 'type', t0: 35.2, cps: 22, t1: 36.9, text: '■ END OF TRANSMISSION', font: MONO, w: 400, size: 28, color: C.dim, y: 1478 },
  ];
  const ITEMS = VERT ? ITEMS_V : ITEMS_H;

  const IMPACTS = [5.75, 22.8, 25.2, 31.3];
  const BEEPS = [2.6, 6.8, 11.9, 18.7, 27.9];
  const POWER_ON = 0.35, POWER_OFF = 36.9;

  // ── 글리치 사건 ────────────────────────────────────────────
  const GLITCHES = [
    { t: 0.0, d: 1.2, a: 0.9 }, { t: 1.25, d: 0.3, a: 0.6 }, { t: 2.4, d: 0.3, a: 0.55 },
    { t: 5.72, d: 0.25, a: 0.6 }, { t: 6.3, d: 0.4, a: 0.75 }, { t: 11.5, d: 0.35, a: 0.65 },
    { t: 17.0, d: 0.4, a: 0.85 }, { t: 17.65, d: 0.15, a: 0.5 }, { t: 18.15, d: 0.2, a: 0.5 },
    { t: 22.4, d: 0.4, a: 0.75 }, { t: 24.98, d: 0.25, a: 0.95 }, { t: 27.7, d: 0.3, a: 0.65 },
    { t: 30.28, d: 0.14, a: 0.4 }, { t: 30.9, d: 0.4, a: 0.85 }, { t: 36.8, d: 0.15, a: 0.4 },
  ];
  // 잔 글리치 — 기관명 화면(31.5~36.8)은 깨끗하게 둔다
  for (let k = 0; k < 20; k++) {
    const t = 3.1 + k * 1.55 + hash(k, 3) * 0.9;
    if (t > 31.2) break;
    GLITCHES.push({ t, d: 0.05 + hash(k, 4) * 0.08, a: 0.18 + hash(k, 5) * 0.22 });
  }

  function glitch(t) {
    const f = Math.floor(t * FPS);
    let g = 0;
    for (const e of GLITCHES) {
      const x = t - e.t;
      if (x >= 0 && x < e.d) g += e.a * Math.pow(1 - x / e.d, 0.7) * (0.55 + 0.45 * hash(f, 17, e.t * 100));
    }
    return clamp(g + 0.025);
  }
  function noiseLevel(t) {
    let n = 0.05 + 0.55 * glitch(t);
    if (t < 2.4) n += 0.5 * (1 - t / 2.4);
    if (t > 31.5 && t < 36.8) n = Math.min(n, 0.05);
    return clamp(n, 0, 0.9);
  }

  // ── 캔버스 ─────────────────────────────────────────────────
  const out = document.getElementById('c');
  out.width = W; out.height = H;
  out.style.aspectRatio = `${W} / ${H}`;
  out.style.maxWidth = `calc(100vh * ${W} / ${H})`;
  const octx = out.getContext('2d');
  const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const buf = mk(), bctx = buf.getContext('2d');
  const main = mk(), mctx = main.getContext('2d');

  const bg = mk(); {
    const g = bg.getContext('2d');
    const rg = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * 0.7);
    rg.addColorStop(0, '#0b1422'); rg.addColorStop(1, '#020307');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,210,255,0.035)'; g.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
    for (let y = 0; y <= H; y += 60) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
  }
  const vignette = mk(); {
    const g = vignette.getContext('2d');
    const rg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.53);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.78)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  const scan = mk(1, 4); {
    const g = scan.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(0, 2, 1, 2);
  }
  const scanPat = mctx.createPattern(scan, 'repeat');
  const NOISE = [];
  for (let n = 0; n < 8; n++) {
    const nw = W / 4, nh = H / 4;
    const c = mk(nw, nh), g = c.getContext('2d'), id = g.createImageData(nw, nh);
    for (let i = 0; i < nw * nh; i++) {
      const v = Math.floor(hash(i, n, 99) * 255);
      id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = Math.min(255, v + 12); id.data[i * 4 + 3] = 255;
    }
    g.putImageData(id, 0, 0); NOISE.push(c);
  }

  // ── 글자 그리기 ────────────────────────────────────────────
  let G = 0, F = 0; // 현재 프레임의 글리치 세기, 프레임 번호
  function font(it, size) { return `${it.w || 400} ${size || it.size}px ${it.font}`; }

  // 색수차(RGB 분리) + 빛번짐
  function chromaText(ctx, s, x, y, color, glow) {
    const off = 1.5 + G * 14;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 + G * 0.3;
    ctx.fillStyle = 'rgba(255,40,90,0.9)'; ctx.fillText(s, x - off, y);
    ctx.fillStyle = 'rgba(0,200,255,0.9)'; ctx.fillText(s, x + off, y + G * 2);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = glow || 'rgba(127,246,255,0.45)';
    ctx.shadowBlur = glow ? 34 : 16;
    ctx.fillText(s, x, y);
    ctx.restore();
  }

  function layout(ctx, it) {
    ctx.font = font(it);
    const chars = Array.from(it.text);
    const widths = chars.map(ch => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = (it.x != null ? it.x : W / 2 - total / 2);
    const xs = widths.map(w => { const r = x; x += w; return r; });
    return { chars, widths, xs, total, x0: xs[0] ?? x, x1: x };
  }

  function drawDecode(ctx, it, t) {
    const L = layout(ctx, it), n = L.chars.length;
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) {
      const ch = L.chars[i];
      if (ch === ' ') continue;
      const appear = it.t0 + i * 0.012;
      if (t < appear) continue;
      const resolve = it.t0 + it.dur * 0.85 * (i / Math.max(1, n - 1)) + hash(i, 77, it.t0 * 10) * it.dur * 0.15;
      if (t < resolve) {
        const s = SCRAMBLE[Math.floor(hash(i, F >> 1, it.t0 * 10) * SCRAMBLE.length)];
        ctx.globalAlpha = 0.75;
        chromaText(ctx, s, L.xs[i], it.y, C.dim);
        ctx.globalAlpha = 1;
      } else {
        const flash = clamp(1 - (t - resolve) / 0.12);
        chromaText(ctx, ch, L.xs[i], it.y, flash > 0 ? '#ffffff' : it.color, it.glow);
      }
    }
  }

  function drawType(ctx, it, t) {
    const L = layout(ctx, it);
    const shown = Math.min(L.chars.length, Math.floor((t - it.t0) * it.cps));
    const s = L.chars.slice(0, shown).join('');
    chromaText(ctx, s, L.x0, it.y, it.color, it.glow);
    const doneAt = it.t0 + L.chars.length / it.cps;
    const next = ITEMS.some(o => o.k === 'type' && o.t0 > it.t0 && o.t0 <= t && o.t1 === it.t1);
    if (!next && t < doneAt + 0.9 && Math.floor(t * 3.2) % 2 === 0) {
      const cx = L.xs[shown] ?? L.x1;
      ctx.fillStyle = it.color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(cx + 6, it.y - it.size * 0.8, it.size * 0.45, it.size * 0.92);
      ctx.globalAlpha = 1;
    }
  }

  function drawFade(ctx, it, t) {
    const L = layout(ctx, it);
    const a = ease((t - it.t0) / it.dur);
    ctx.globalAlpha = a;
    chromaText(ctx, it.text, L.x0, it.y + (1 - a) * 18, it.color, it.glow);
    ctx.globalAlpha = 1;
  }

  function drawWarn(ctx, it, t) {
    if (Math.floor((t - it.t0) * 4) % 2 === 1) return;
    const L = layout(ctx, it);
    const pad = 28;
    ctx.strokeStyle = it.color; ctx.lineWidth = 3;
    ctx.strokeRect(L.x0 - pad, it.y - it.size - pad * 0.6, L.total + pad * 2, it.size + pad * 1.6);
    ctx.fillStyle = 'rgba(255,170,60,0.08)';
    ctx.fillRect(L.x0 - pad, it.y - it.size - pad * 0.6, L.total + pad * 2, it.size + pad * 1.6);
    chromaText(ctx, it.text, L.x0, it.y, it.color, 'rgba(255,170,60,0.6)');
  }

  function drawProgress(ctx, it, t) {
    const bw = it.bw || 920, bh = 26, x = W / 2 - bw / 2, y = it.y;
    let p = clamp((t - it.f0) / (it.f1 - it.f0));
    p = Math.floor(ease(p) * 48) / 48;
    if (p > 0.55 && p < 0.7 && hash(F >> 2, 5) < 0.5) p -= 0.04; // 잠깐 멈칫
    p = clamp(p);
    ctx.font = `400 26px ${MONO}`;
    ctx.fillStyle = C.dim;
    ctx.fillText('시간축 동기화   Δt = −20Y 00D 00H', x, y - 18);
    const pct = `${Math.round(p * 100).toString().padStart(3, ' ')}%`;
    ctx.fillText(pct, x + bw - ctx.measureText(pct).width, y - 18);
    ctx.strokeStyle = 'rgba(127,246,255,0.7)'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, bw, bh);
    const cells = Math.round(bw / 20), cw = (bw - 8) / cells;
    for (let i = 0; i < cells; i++) {
      if (i / cells >= p) break;
      ctx.fillStyle = i / cells > p - 0.06 ? '#ffffff' : C.cyan;
      ctx.fillRect(x + 4 + i * cw, y + 4, cw - 3, bh - 8);
    }
  }

  function drawLock(ctx, it, t) {
    const k = ease((t - it.t0) / (it.lockAt - it.t0));
    const locked = t >= it.lockAt;
    const r = lerp(it.r0 || 430, 92, k);
    const rot = (1 - k) * 1.4;
    const col = locked ? C.gold : C.cyan;
    ctx.save();
    ctx.translate(it.cx, it.cy);
    ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.shadowColor = col; ctx.shadowBlur = 18;
    for (let q = 0; q < 4; q++) {
      ctx.save();
      ctx.rotate(rot + q * Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(-r, -r + 46); ctx.lineTo(-r, -r); ctx.lineTo(-r + 46, -r);
      ctx.stroke();
      ctx.restore();
    }
    ctx.lineWidth = 1.5; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 1.25, 0); ctx.lineTo(-r * 0.3, 0); ctx.moveTo(r * 0.3, 0); ctx.lineTo(r * 1.25, 0);
    ctx.moveTo(0, -r * 1.25); ctx.lineTo(0, -r * 0.3); ctx.moveTo(0, r * 0.3); ctx.lineTo(0, r * 1.25); ctx.stroke();
    ctx.globalAlpha = 1;
    const pulse = locked ? 1 + 0.35 * Math.sin((t - it.lockAt) * 14) : 1;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, 0, 9 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.font = `700 30px ${MONO}`;
    const label = locked ? 'TARGET LOCKED · 좌표 고정 완료' : `LOCKING TARGET ${'.'.repeat(1 + (F >> 3) % 3)}`;
    const lw = ctx.measureText(locked ? label : 'LOCKING TARGET ...').width;
    chromaText(ctx, label, it.cx - lw / 2, it.cy + (it.labelDy || 200), col);
  }

  function drawRule(ctx, it, t) {
    const k = ease((t - it.t0) / it.grow);
    const w = it.width * k;
    const g = ctx.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0);
    g.addColorStop(0, 'rgba(127,246,255,0)'); g.addColorStop(0.5, 'rgba(127,246,255,0.95)'); g.addColorStop(1, 'rgba(127,246,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(W / 2 - w / 2, it.y, w, 3);
  }

  function drawBlink(ctx, it, t) {
    if (Math.floor(t * 5) % 2) return;
    const L = layout(ctx, it);
    chromaText(ctx, it.text, L.x0, it.y, it.color);
  }

  const DRAW = { decode: drawDecode, big: drawDecode, type: drawType, fade: drawFade, warn: drawWarn,
                 progress: drawProgress, lock: drawLock, rule: drawRule, blink: drawBlink };

  // ── 화면 계기판 ────────────────────────────────────────────
  function activity(t) {
    let a = 0;
    for (const it of ITEMS) {
      if (it.k === 'type') {
        const end = it.t0 + Array.from(it.text).length / it.cps;
        if (t >= it.t0 && t < end) a = 1;
      } else if (it.k === 'decode' || it.k === 'big') {
        if (t >= it.t0 && t < it.t0 + it.dur) a = Math.max(a, 0.8);
      }
    }
    return a;
  }

  function drawHUD(ctx, t) {
    const m = 56, L = 54;
    const calm = t > 31.5;
    ctx.strokeStyle = 'rgba(150,230,255,0.55)'; ctx.lineWidth = 3;
    const corner = (x, y, sx, sy) => { ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke(); };
    corner(m, m, 1, 1); corner(W - m, m, -1, 1); corner(m, H - m, 1, -1); corner(W - m, H - m, -1, -1);

    ctx.font = `700 24px ${MONO}`;
    ctx.textBaseline = 'alphabetic';
    const rec = Math.floor(t * 2) % 2 === 0;
    ctx.fillStyle = rec ? C.red : 'rgba(255,59,107,0.25)';
    ctx.beginPath(); ctx.arc(m + 34, m + 38, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.dim;
    ctx.fillText(calm ? 'TRANSMISSION · DECODED' : 'INCOMING TRANSMISSION', m + 56, m + 46);
    ctx.font = `400 22px ${MONO}`;
    const sec = String(17 + Math.floor(t)).padStart(2, '0');
    ctx.fillText(`SRC 2046-03-02 08:40:${sec} KST`, m + 56, m + 80);

    const sig = calm ? 99 : Math.round(clamp(0.92 - glitch(t) * 0.9 - (t < 2.4 ? 0.6 * (1 - t / 2.4) : 0), 0.03, 0.99) * 100);
    const r1 = `Δt  −20Y 00D 00H`;
    const r2 = `SIG ${String(sig).padStart(3, ' ')}%  ${'▮'.repeat(Math.round(sig / 20))}${'▯'.repeat(5 - Math.round(sig / 20))}`;
    ctx.font = `400 22px ${MONO}`;
    ctx.fillText(r1, W - m - 34 - ctx.measureText(r1).width, m + 46);
    ctx.fillText(r2, W - m - 34 - ctx.measureText(r2).width, m + 80);

    const pk = `PKT ${String(Math.floor(t * FPS)).padStart(4, '0')}/${Math.round(DUR * FPS)}`;
    ctx.fillText(pk, m + 34, H - m - 30);
    const rx = 'RX · 2026 · GYEONGGI';
    ctx.fillText(rx, W - m - 34 - ctx.measureText(rx).width, H - m - 30);

    // 좌우 데이터 열
    ctx.font = `400 16px ${MONO}`;
    ctx.fillStyle = 'rgba(120,220,255,0.10)';
    const tick = F >> 2;
    const rows = VERT ? 34 : 22, groups = VERT ? 2 : 4;
    for (let row = 0; row < rows; row++) {
      const y = (VERT ? 260 : 190) + row * 32;
      let s1 = '', s2 = '';
      for (let j = 0; j < groups; j++) {
        s1 += Math.floor(hash(row, j, tick + row) * 65536).toString(16).padStart(4, '0').toUpperCase() + ' ';
        s2 += Math.floor(hash(row, j + 9, tick + row * 3) * 65536).toString(16).padStart(4, '0').toUpperCase() + ' ';
      }
      ctx.fillText(s1, 96, y);
      ctx.fillText(s2, W - 96 - ctx.measureText(s2).width, y);
    }

    // 오실로스코프
    const act = activity(t);
    const amp = (calm ? 3 : 6) + 46 * act * (0.55 + 0.45 * hash(F, 3));
    const y0 = VERT ? H - 360 : H - 150, sx0 = VERT ? 150 : 300;
    ctx.save();
    ctx.strokeStyle = 'rgba(127,246,255,0.75)'; ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(127,246,255,0.8)'; ctx.shadowBlur = 10;
    ctx.beginPath();
    const p1 = hash(F, 1) * 6.28, p2 = hash(F, 2) * 6.28;
    for (let x = sx0; x <= W - sx0; x += 6) {
      const u = (x - sx0) / (W - 2 * sx0);
      const env = Math.sin(u * Math.PI);
      const y = y0 + env * amp * (Math.sin(u * 38 + p1) * 0.6 + Math.sin(u * 91 + p2) * 0.3 + (hash(x, F) - 0.5) * 0.5 * act);
      x === sx0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ── 한 프레임 ──────────────────────────────────────────────
  function renderAt(t) {
    F = Math.floor(t * FPS + 1e-6);
    G = glitch(t);

    // 1) 내용
    bctx.globalCompositeOperation = 'source-over';
    bctx.globalAlpha = 1;
    bctx.drawImage(bg, 0, 0);
    drawHUD(bctx, t);
    for (const it of ITEMS) if (t >= it.t0 && t < it.t1) DRAW[it.k](bctx, it, t);

    // 2) 화면 찢김(가로 띠 밀림)
    mctx.globalCompositeOperation = 'source-over';
    mctx.globalAlpha = 1;
    mctx.drawImage(buf, 0, 0);
    const bands = Math.floor(G * 14);
    for (let b = 0; b < bands; b++) {
      const y = Math.floor(hash(F, b, 11) * H);
      const h = 4 + Math.floor(hash(F, b, 12) * 70 * (0.4 + G));
      const dx = (hash(F, b, 13) - 0.5) * 260 * G;
      mctx.drawImage(buf, 0, y, W, h, dx, y, W, h);
      if (hash(F, b, 14) < 0.25) {
        mctx.fillStyle = hash(F, b, 15) < 0.5 ? 'rgba(255,40,90,0.18)' : 'rgba(0,220,255,0.18)';
        mctx.fillRect(0, y, W, h);
      }
    }

    // 3) 잡음 · 주사선 · 롤링 바 · 비네팅 · 깜빡임
    const nl = noiseLevel(t);
    mctx.imageSmoothingEnabled = false;
    mctx.globalCompositeOperation = 'screen';
    mctx.globalAlpha = nl;
    mctx.drawImage(NOISE[F % NOISE.length], 0, 0, W, H);
    mctx.imageSmoothingEnabled = true;
    mctx.globalAlpha = 1;
    mctx.globalCompositeOperation = 'source-over';
    const by = (((t * 0.22) % 1.3) - 0.15) * H;
    const bgd = mctx.createLinearGradient(0, by - 90, 0, by + 90);
    bgd.addColorStop(0, 'rgba(170,235,255,0)'); bgd.addColorStop(0.5, 'rgba(170,235,255,0.045)'); bgd.addColorStop(1, 'rgba(170,235,255,0)');
    mctx.fillStyle = bgd; mctx.fillRect(0, by - 90, W, 180);
    mctx.fillStyle = scanPat; mctx.fillRect(0, 0, W, H);
    mctx.drawImage(vignette, 0, 0);
    mctx.fillStyle = `rgba(0,0,0,${0.05 * hash(F, 9)})`; mctx.fillRect(0, 0, W, H);

    // 4) 브라운관 켜짐/꺼짐
    octx.fillStyle = '#000'; octx.fillRect(0, 0, W, H);
    let sx = 1, sy = 1, bright = 0;
    if (t < POWER_ON) { sy = Math.max(0.004, ease(t / POWER_ON)); bright = 1 - t / POWER_ON; }
    const off = t - POWER_OFF;
    if (off >= 0) {
      if (off < 0.3) { sy = Math.max(0.004, 1 - ease(off / 0.3)); bright = off / 0.3; }
      else if (off < 0.6) { sy = 0.004; sx = Math.max(0.002, 1 - ease((off - 0.3) / 0.3)); bright = 1; }
      else if (off < 0.85) { sy = 0; sx = 0; }
      else { sx = 0; sy = 0; }
    }
    if (sx > 0 && sy > 0) {
      const w = W * sx, h = Math.max(3, H * sy);
      octx.drawImage(main, W / 2 - w / 2, H / 2 - h / 2, w, h);
      if (bright > 0) {
        octx.globalCompositeOperation = 'lighter';
        octx.fillStyle = `rgba(200,245,255,${0.85 * bright})`;
        octx.fillRect(W / 2 - w / 2, H / 2 - h / 2, w, h);
        octx.globalCompositeOperation = 'source-over';
      }
    }
    if (off >= 0.6 && off < 0.85) { // 마지막 잔광 점
      const a = 1 - (off - 0.6) / 0.25;
      const rg = octx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 40);
      rg.addColorStop(0, `rgba(220,250,255,${a})`); rg.addColorStop(1, 'rgba(220,250,255,0)');
      octx.fillStyle = rg; octx.fillRect(W / 2 - 40, H / 2 - 40, 80, 80);
    }
  }

  // ── 소리용 큐 ───────────────────────────────────────────────
  function getCues() {
    const ticks = [], decodes = [];
    for (const it of ITEMS) {
      if (it.k === 'type') {
        Array.from(it.text).forEach((ch, i) => { if (ch !== ' ') ticks.push(+(it.t0 + i / it.cps).toFixed(4)); });
      } else if (it.k === 'decode' || it.k === 'big') {
        decodes.push([it.t0, it.t0 + it.dur]);
      }
    }
    const noise = [];
    for (let i = 0; i <= DUR * 100; i++) noise.push(+noiseLevel(i / 100).toFixed(4));
    const warn = ITEMS.find(i => i.k === 'warn'), prog = ITEMS.find(i => i.k === 'progress'), lock = ITEMS.find(i => i.k === 'lock');
    return {
      duration: DUR, fps: FPS, ticks, decodes, impacts: IMPACTS, beeps: BEEPS,
      glitches: GLITCHES.map(g => [g.t, g.d, g.a]),
      warn: [warn.t0, warn.t1], progress: [prog.f0, prog.f1], lock: [lock.t0, lock.lockAt],
      powerOn: POWER_ON, powerOff: POWER_OFF, noise, noiseRate: 100,
    };
  }

  // ── 시작 ───────────────────────────────────────────────────
  async function loadFonts() {
    const all = ITEMS.map(i => i.text || '').join('') + SCRAMBLE +
      'INCOMING TRANSMISSION DECODED SRC KST Δt−20YDHSIG%▮▯PKT/RX·GYEONGGI0123456789ABCDEF시간축동기화 LOCKING TARGET.좌표고정완료';
    await Promise.all([
      document.fonts.load(`400 40px "Nanum Gothic Coding"`, all),
      document.fonts.load(`700 40px "Nanum Gothic Coding"`, all),
      document.fonts.load(`400 40px "Noto Sans KR"`, all),
      document.fonts.load(`900 40px "Noto Sans KR"`, all),
    ]);
    await document.fonts.ready;
  }

  window.TRANSMISSION = { renderAt, getCues, W, H, FPS, DUR };
  loadFonts().then(() => {
    window.TRANSMISSION.ready = true;
    if (new URLSearchParams(location.search).has('render')) { renderAt(0); return; }
    // 미리보기: 실시간 반복 재생 (스페이스 = 일시정지)
    let paused = false, t0 = performance.now(), held = 0;
    addEventListener('keydown', e => {
      if (e.code === 'Space') { paused = !paused; if (!paused) t0 = performance.now() - held * 1000; }
    });
    const loop = now => {
      if (!paused) held = ((now - t0) / 1000) % DUR;
      renderAt(held);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
})();
