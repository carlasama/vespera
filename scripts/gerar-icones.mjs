// Gera os PNGs do app a partir do desenho do ícone, usando o Chromium do Playwright.
// Uso: npm run icons
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';

// O desenho é o próprio favicon (lua em pixel); aqui só muda a margem.
const favicon = await readFile('public/icons/favicon.svg', 'utf8');
const desenho = (pad) => `<!doctype html><html><body style="margin:0;background:#08091A">
<div style="width:512px;height:512px;display:flex;align-items:center;justify-content:center">
<div style="width:${512 - 2 * pad}px;height:${512 - 2 * pad}px">${favicon.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`;

const saidas = [
  { arquivo: 'icon-192.png', tamanho: 192, pad: 0 },
  { arquivo: 'icon-512.png', tamanho: 512, pad: 0 },
  { arquivo: 'apple-touch-icon.png', tamanho: 180, pad: 0 },
  // Ícone "maskable": desenho dentro da zona segura (80% central).
  { arquivo: 'icon-maskable-512.png', tamanho: 512, pad: 52 },
];

await mkdir('public/icons', { recursive: true });
const executablePath = process.env.PW_CHROMIUM ?? undefined;
const navegador = await chromium.launch({ executablePath });
for (const { arquivo, tamanho, pad } of saidas) {
  const pagina = await navegador.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: tamanho / 512 });
  await pagina.setContent(desenho(pad));
  await pagina.screenshot({ path: `public/icons/${arquivo}`, clip: { x: 0, y: 0, width: 512, height: 512 } });
  await pagina.close();
}
await navegador.close();
console.log('Ícones gerados em public/icons');
