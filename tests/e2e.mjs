// Prueba de humo en navegador: node tests/e2e.mjs [--shots dir]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const shotsIdx = process.argv.indexOf('--shots');
const shots = shotsIdx > -1 ? process.argv[shotsIdx + 1] : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

const port = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 700));
const url = `http://127.0.0.1:${port}/index.html`;

const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // localStorage corrupto no rompe
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('cotizador:v1', '{oops'));
  await page.reload();
  await page.waitForSelector('#handle');

  // Paso 1
  await page.fill('#handle', '@alegonzales');
  await page.fill('#followers', '20000');
  await page.fill('#avgViews', '6000');
  await page.fill('#engagement', '7');
  await page.selectOption('#niche', 'belleza');
  assert.equal(await page.textContent('#hello'), 'Hola, @alegonzales');
  if (shots) await page.screenshot({ path: `${shots}/1-perfil.png`, fullPage: true });

  // Paso 2
  await page.click('#next');
  await page.click('#peruBand button[data-v="gt85"]');
  assert.match(await page.textContent('#factorChips'), /Factor combinado/);
  if (shots) await page.screenshot({ path: `${shots}/2-audiencia.png`, fullPage: true });

  // Paso 3
  await page.click('#next');
  const price = await page.textContent('.rate.hero .price');
  assert.match(price, /^S\/ \d/);
  if (shots) await page.screenshot({ path: `${shots}/3-tarifario.png`, fullPage: true });

  // Paso 4
  await page.click('#next');
  await page.fill('#brand', 'Adidas 💖');
  await page.fill('#qty-0', '2');
  await page.selectOption('#rights-0', 'spark');
  await page.selectOption('#days-0', '30');
  await page.click('#addDeliv');
  await page.selectOption('#fmt-1', 'igrepost');
  await page.selectOption('#urgency', 'rapida');
  const big = await page.textContent('.proposal .big');
  assert.match(big, /^S\/ [1-9]/, 'total > 0');
  assert.match(await page.inputValue('#waText'), /Adidas 💖/);

  // Oferta baja → contraoferta
  await page.fill('#offer', '100');
  assert.match(await page.textContent('#verdict'), /debajo de tu mínimo/);

  // RH
  await page.click('#billing button[data-v="rh"]');
  assert.match(await page.textContent('#proposal'), /recibo por honorarios/i);
  if (shots) await page.screenshot({ path: `${shots}/4-cotizador.png`, fullPage: true });

  // Copiar
  await page.click('#copyWa');
  await page.waitForFunction(() => document.getElementById('status').textContent.length > 0);
  assert.match(await page.textContent('#status'), /Copiado|cópialo/);

  // PDF
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('#pdfBtn')]);
  assert.equal(download.suggestedFilename(), 'Propuesta Adidas.pdf');
  const p = await download.path();
  const head = fs.readFileSync(p).subarray(0, 5).toString();
  assert.equal(head, '%PDF-');
  if (shots) fs.copyFileSync(p, `${shots}/propuesta.pdf`);

  // Persistencia
  await page.reload();
  await page.waitForSelector('#brand');
  assert.equal(await page.inputValue('#brand'), 'Adidas 💖');
  await page.click('[data-go="1"]');
  assert.equal(await page.inputValue('#followers'), '20000');

  // Sin entregables → botones deshabilitados
  await page.click('[data-go="4"]');
  await page.click('[data-del="1"]');
  await page.click('[data-del="0"]');
  assert.equal(await page.isDisabled('#copyWa'), true);
  assert.equal(await page.isDisabled('#pdfBtn'), true);

  // Sin desborde horizontal a 360px
  await page.setViewportSize({ width: 360, height: 800 });
  for (const n of [1, 2, 3, 4]) {
    await page.click(`[data-go="${n}"]`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `paso ${n} desborda ${overflow}px`);
  }

  // Tema oscuro
  if (shots) {
    await page.click('#addDeliv');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.click('[data-go="3"]');
    await page.screenshot({ path: `${shots}/5-oscuro.png` });
  }

  assert.deepEqual(errors, [], 'errores de consola');
  console.log('e2e OK');
} finally {
  await browser.close();
  server.kill();
}
