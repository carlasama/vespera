// Gera os PNGs do app a partir do desenho do ícone, usando o Chromium do Playwright.
// Uso: npm run icons
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const desenho = (pad) => `<!doctype html><html><body style="margin:0">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="#0E3B36"/>
<g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
<clipPath id="c"><rect x="0" y="0" width="512" height="290"/></clipPath>
<circle cx="256" cy="290" r="140" fill="#C6F432" clip-path="url(#c)"/>
<rect x="96" y="318" width="320" height="28" rx="14" fill="#C6F432"/>
<rect x="156" y="370" width="200" height="28" rx="14" fill="#C6F432"/>
</g></svg></body></html>`;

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
