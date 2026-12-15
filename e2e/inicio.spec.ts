import { expect, test } from '@playwright/test';

test('quem chega pela primeira vez vê o começo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Qual hábito vem primeiro?' })).toBeVisible();
});

test('tem manifesto para ser instalável', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const resposta = await page.request.get(href!);
  const manifesto = await resposta.json();
  expect(manifesto.name).toBe('Véspera');
  expect(manifesto.display).toBe('standalone');
  expect(manifesto.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
});

test('não embute arquivos como data: URI (a política de segurança bloquearia)', async ({ page }) => {
  await page.goto('/');
  const folhas = await page.locator('link[rel="stylesheet"]').evaluateAll((ls) => ls.map((l) => (l as HTMLLinkElement).href));
  for (const href of folhas) {
    const css = await (await page.request.get(href)).text();
    expect(css).not.toContain('url(data:');
  }
});
