/* promo/capture.js — graba planos reales del sitio para el video promo.
   Uso: node capture.js <es|en> <outDir>   (el sitio debe estar en http://127.0.0.1:8911) */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const LANG = process.argv[2] === 'en' ? 'en' : 'es';
const OUT = process.argv[3];
const BASE = 'http://127.0.0.1:8911/index.html';

const IDEA = LANG === 'en'
  ? 'A neighborhood app to share tools and skills'
  : 'Una app para que los vecinos compartan herramientas';

const MOCK = LANG === 'en' ? {
  plan: {
    preparacion: { technique: '"How might we...?"', exercise: 'Turn "neighbors never lend tools" into 3 open questions and pick the one that excites you most.' },
    incubacion: { technique: 'Creative walk', exercise: 'Walk your block for 15 minutes with no phone and notice what people keep but never use.' },
    iluminacion: { technique: 'Crazy 8s', exercise: 'Sketch 8 ways a neighbor could request a drill in under a minute.' },
    implementacion: { technique: 'MVP (minimum viable product)', exercise: 'Test a shared spreadsheet with 10 neighbors before building any app.' },
    llmPrompt: 'Act as a facilitator for a 4-phase ideation process.',
  },
  ideas: [
    { title: 'Tool library at the lobby', pitch: 'A lockable shelf where each building keeps its most-borrowed tools.' },
    { title: 'Skill swap Saturdays', pitch: 'Neighbors trade an hour of repair help for an hour of anything else.' },
    { title: 'Borrow-by-QR', pitch: 'Stick a QR on each tool; scan to see who has it and when it returns.' },
    { title: 'Street starter kits', pitch: 'Curated kits for new tenants: ladder, drill, basics, lent by the block.' },
  ],
} : {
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
  const dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir, size: { width: 1280, height: 800 } },
  });
  await context.addInitScript((l) => { try { localStorage.setItem('lab-creatividad-lang', l); } catch (_) {} }, LANG);
  const page = await context.newPage();
  await page.route('**/.netlify/functions/generate', async (route) => {
    await new Promise((r) => setTimeout(r, 2600));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK) });
  });
  await fn(page);
  await context.close();
  await browser.close();
  const f = fs.readdirSync(dir).find((x) => x.endsWith('.webm'));
  fs.renameSync(path.join(dir, f), path.join(OUT, name + '.webm'));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('OK', name);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  // A · fase Iluminación: rejilla de técnicas + dado
  await record('dice-' + LANG, async (page) => {
    await page.goto(BASE + '#iluminacion');
    await page.waitForTimeout(3200);
    await page.click('#iluminacion .dice-btn');
    await page.waitForTimeout(5200);
  });

  // B · idea → loading → plan → ideas rápidas
  await record('plan-' + LANG, async (page) => {
    await page.goto(BASE);
    await page.waitForTimeout(2600);
    await page.click('#hero-plan-input');
    await page.type('#hero-plan-input', IDEA, { delay: 55 });
    await page.waitForTimeout(500);
    await page.click('.hero-plan__send');
    await page.waitForTimeout(6200);
    await page.click('#tab-ideas');
    await page.waitForTimeout(2200);
  });

  // C · escena Reto: tirar el dado
  await record('reto-' + LANG, async (page) => {
    await page.goto(BASE + '#reto');
    await page.waitForTimeout(2800);
    await page.click('#reto-stage .phase-card__shuffle');
    await page.waitForTimeout(5200);
  });
})().catch((e) => { console.error('CAPTURE FAILED', e); process.exit(1); });
