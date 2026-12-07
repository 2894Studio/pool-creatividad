/* promo/render-tour.js — renderiza promo/tour.html cuadro a cuadro a MP4 1920x1080.
   Uso: node render-tour.js <outFile.mp4> [t1 t2 ...]  (con tiempos: sólo guarda esos fotogramas como PNG) */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const STILLS = process.argv.slice(3).map(parseFloat);

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto('http://127.0.0.1:8912/promo/tour.html');
  await page.waitForFunction(() => window.READY === true);

  if (STILLS.length) {
    for (const t of STILLS) {
      await page.evaluate((x) => window.renderAt(x), t);
      await page.screenshot({ path: OUT.replace(/\.mp4$/, '') + '-' + t.toFixed(2) + '.png' });
    }
    await browser.close();
    return;
  }

  const total = await page.evaluate(() => window.TOTAL);
  const fps = await page.evaluate(() => window.FPS);
  const dir = OUT.replace(/\.mp4$/, '') + '-frames';
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (let f = 0; f < Math.round(total * fps); f++) {
    await page.evaluate((t) => window.renderAt(t), f / fps);
    await page.screenshot({ path: path.join(dir, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 94 });
  }
  await browser.close();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(dir, '%05d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', OUT]);
  console.log('MP4', OUT);
})().catch((e) => { console.error('RENDER FAILED', e); process.exit(1); });
