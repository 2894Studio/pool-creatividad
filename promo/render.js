/* promo/render.js — avanza la composición cuadro a cuadro y arma el MP4 con ffmpeg.
   Uso: node render.js <1x1|4x5> <es|en> <outDir> [url] [startSec] [endSec] */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FMT = process.argv[2] === '4x5' ? '4x5' : '1x1';
const LANG = process.argv[3] === 'en' ? 'en' : 'es';
const OUT = process.argv[4];
const URLTXT = process.argv[5] || '';
const START = parseFloat(process.argv[6] || '0');
const END = process.argv[7] ? parseFloat(process.argv[7]) : null;
const H = FMT === '4x5' ? 1350 : 1080;
const name = 'break-the-block-' + FMT + '-' + LANG;
const framesDir = path.join(OUT, 'frames-' + name);

(async () => {
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 1080, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const qs = '?fmt=' + FMT + '&lang=' + LANG + (URLTXT ? '&url=' + encodeURIComponent(URLTXT) : '');
  await page.goto('http://127.0.0.1:8912/promo/index.html' + qs);
  await page.waitForFunction(() => window.READY === true && typeof window.renderAt === 'function');
  const total = await page.evaluate(() => window.TOTAL);
  const fps = await page.evaluate(() => window.FPS);
  const first = Math.round(START * fps);
  const last = Math.round((END == null ? total : END) * fps);
  for (let f = first; f < last; f++) {
    await page.evaluate((t) => window.renderAt(t), f / fps);
    await page.screenshot({ path: path.join(framesDir, String(f - first).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 94 });
  }
  await browser.close();
  const mp4 = path.join(OUT, name + (END != null || START ? '-test' : '') + '.mp4');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(framesDir, '%05d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', mp4]);
  console.log('MP4', mp4);
})().catch((e) => { console.error('RENDER FAILED', e); process.exit(1); });
