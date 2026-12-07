/* promo/capture-tour.js — graba los momentos del recorrido 16:9 (sitio en http://127.0.0.1:8911).
   Uso: node capture-tour.js <outDir> */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const ONLY = process.argv[3] ? process.argv[3].split(',') : null; // grabar sólo estos planos
const BASE = 'http://127.0.0.1:8911/index.html';
const VW = 1600, VH = 900;

const MOCK = {
  plan: {
    preparacion: { technique: '"¿Cómo podríamos...?"', exercise: 'Convierte "los vecinos no prestan herramientas" en 3 preguntas abiertas y elige la que más te inspire.' },
    incubacion: { technique: 'Paseo creativo', exercise: 'Camina tu manzana 15 minutos sin móvil y fíjate en lo que la gente guarda y nunca usa.' },
    iluminacion: { technique: 'Crazy 8s', exercise: 'Dibuja 8 formas en que un vecino pediría un taladro en menos de un minuto.' },
    implementacion: { technique: 'MVP (producto mínimo viable)', exercise: 'Prueba una hoja compartida con 10 vecinos antes de construir ninguna app.' },
    llmPrompt: 'Actúa como facilitador de un proceso de ideación en 4 fases.',
  },
  ideas: [
    { title: 'Biblioteca de herramientas', pitch: 'Una estantería con llave en el portal con las herramientas más prestadas.' },
    { title: 'Sábados de intercambio', pitch: 'Una hora de ayuda con reparaciones a cambio de una hora de lo que sea.' },
    { title: 'Préstamo por QR', pitch: 'Un QR en cada herramienta: escaneas y ves quién la tiene y cuándo vuelve.' },
    { title: 'Kits de bienvenida', pitch: 'Kits para nuevos inquilinos: escalera, taladro y básicos, prestados por el barrio.' },
  ],
};

async function record(name, fn) {
  if (ONLY && !ONLY.includes(name)) return;
  const dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const context = await browser.newContext({ viewport: { width: VW, height: VH }, recordVideo: { dir, size: { width: VW, height: VH } } });
  await context.addInitScript(() => { try { localStorage.setItem('lab-creatividad-lang', 'es'); } catch (_) {} });
  const page = await context.newPage();
  await page.route('**/.netlify/functions/generate', async (route) => {
    await new Promise((r) => setTimeout(r, 1400));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK) });
  });
  const t0 = Date.now();
  await fn(page);
  await context.close();
  await browser.close();
  const f = fs.readdirSync(dir).find((x) => x.endsWith('.webm'));
  fs.renameSync(path.join(dir, f), path.join(OUT, name + '.webm'));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('OK', name, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  await record('t-hero', async (page) => {
    await page.goto(BASE);
    await page.waitForTimeout(4200);
  });

  await record('t-ideacion', async (page) => {
    await page.goto(BASE + '#ideacion');
    await page.waitForTimeout(1800);
    // el deslizador formal → informal pasa por el equilibrio
    for (let v = 12; v <= 52; v += 1) {
      await page.evaluate((x) => {
        const i = document.querySelector('.idea-balance input[type="range"]');
        i.value = x; i.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
      await page.waitForTimeout(32);
    }
    await page.waitForTimeout(1200);
  });

  await record('t-dice', async (page) => {
    await page.goto(BASE + '#iluminacion');
    await page.waitForTimeout(2600);
    await page.click('#iluminacion .dice-btn');
    await page.waitForTimeout(4600);
  });

  await record('t-refs', async (page) => {
    await page.goto(BASE + '#referencias');
    await page.waitForTimeout(4500);
    await page.click('#carousel-surprise');
    await page.waitForTimeout(4000);
  });

  await record('t-plan', async (page) => {
    await page.goto(BASE);
    await page.waitForTimeout(2200);
    await page.click('#hero-plan-input');
    await page.type('#hero-plan-input', 'Una app para que los vecinos compartan herramientas', { delay: 40 });
    await page.waitForTimeout(300);
    await page.click('.hero-plan__send');
    await page.waitForTimeout(4600);
  });
  // las otras tres fases: rejilla de técnicas + dado
  for (const [name, scene] of [['t-prep', 'preparacion'], ['t-incu', 'incubacion'], ['t-impl', 'implementacion']]) {
    await record(name, async (page) => {
      await page.goto(BASE + '#' + scene);
      await page.waitForTimeout(2800);
      await page.click('#' + scene + ' .dice-btn');
      await page.waitForTimeout(4600);
    });
  }
})().catch((e) => { console.error('CAPTURE FAILED', e); process.exit(1); });
