// 사용법:
//   node render.js                → 소리 만들고 전체 영상(MP4, 16:9) 렌더
//   node render.js --fmt 9x16     → 세로형(1080×1920) 렌더
//   node render.js --style editorial [--fmt 9x16] → Neo-Brutalist Editorial 판
//   node render.js --stills 3,9,24 → 지정한 초의 정지 화면만 PNG로 저장(점검용, --fmt 와 함께 써도 됨)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const OUT = path.join(DIR, '출력');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  let args = process.argv.slice(2);
  const fi = args.indexOf('--fmt');
  const fmt = fi >= 0 ? args[fi + 1] : '16x9';
  if (fi >= 0) args.splice(fi, 2);
  if (!['16x9', '9x16'].includes(fmt)) throw new Error('--fmt 는 16x9 또는 9x16');
  const si = args.indexOf('--style');
  const style = si >= 0 ? args[si + 1] : 'crt';
  if (si >= 0) args.splice(si, 2);
  if (!['crt', 'editorial'].includes(style)) throw new Error('--style 은 crt 또는 editorial');
  const tag = style === 'editorial' ? `에디토리얼_${fmt}` : fmt;
  const vert = fmt === '9x16';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: vert ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(DIR, 'index.html') + `?render=1&fmt=${fmt}&style=${style}`);
  await page.waitForFunction(() => window.TRANSMISSION && window.TRANSMISSION.ready, null, { timeout: 60000 });
  const { FPS, DUR } = await page.evaluate(() => ({ FPS: TRANSMISSION.FPS, DUR: TRANSMISSION.DUR }));

  const grab = t => page.evaluate(t => {
    TRANSMISSION.renderAt(t);
    return document.getElementById('c').toDataURL('image/png');
  }, t);

  if (args[0] === '--stills') {
    const dir = args[2] || path.join(DIR, '.frames');
    fs.mkdirSync(dir, { recursive: true });
    for (const s of args[1].split(',').map(Number)) {
      const png = Buffer.from((await grab(s)).split(',')[1], 'base64');
      const f = path.join(dir, `still_${tag}_${s.toFixed(2)}.png`);
      fs.writeFileSync(f, png);
      console.log(f);
    }
    await browser.close();
    return;
  }

  // 1) 소리
  const cues = await page.evaluate(() => TRANSMISSION.getCues());
  const cuesFile = path.join(OUT, `cues_${tag}.json`);
  fs.writeFileSync(cuesFile, JSON.stringify(cues));
  const wav = path.join(OUT, `sound_${tag}.wav`);
  execFileSync('python3', [path.join(DIR, 'sound.py'), cuesFile, wav], { stdio: 'inherit' });

  // 2) 영상
  const mp4 = path.join(OUT, `경기도교육청남부연수원_2046교신_${tag}.mp4`);
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-i', wav,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
    mp4,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(DUR * FPS);
  const started = Date.now();
  for (let f = 0; f < total; f++) {
    const png = Buffer.from((await grab(f / FPS)).split(',')[1], 'base64');
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 60 === 0) process.stdout.write(`\r프레임 ${f}/${total}  (${((Date.now() - started) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  await browser.close();
  console.log(`\n완료: ${mp4}`);
})().catch(e => { console.error(e); process.exit(1); });
