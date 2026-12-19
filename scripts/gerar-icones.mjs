// Gera os ícones PNG do PWA a partir de public/icons/icon.svg (usa o Chromium do Playwright).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '../public/icons');
const svg = readFileSync(resolve(dir, 'icon.svg'), 'utf8');
const b = await chromium.launch();
const pg = await b.newPage();
async function png(nome, tam, { mascaravel = false } = {}) {
  const pad = mascaravel ? 0.12 : 0;
  const fundo = mascaravel ? '#00315f' : 'transparent';
  await pg.setViewportSize({ width: tam, height: tam });
  await pg.setContent(`<html><body style="margin:0;background:${fundo}"><div style="width:${tam}px;height:${tam}px;display:grid;place-items:center"><div style="width:${tam * (1 - 2 * pad)}px;height:${tam * (1 - 2 * pad)}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`);
  await pg.screenshot({ path: resolve(dir, nome), omitBackground: !mascaravel });
}
await png('icon-192.png', 192);
await png('icon-512.png', 512);
await png('icon-maskable-512.png', 512, { mascaravel: true });
await png('apple-touch-icon.png', 180, { mascaravel: true });
await b.close();
console.log('ícones gerados em', dir);
