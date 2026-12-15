import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('abre a tela inicial da Véspera', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Véspera' })).toBeVisible();
  await expect(page.getByText('Prepare hoje. Só faça amanhã.')).toBeVisible();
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

for (const tema of ['dia', 'noite'] as const) {
  test(`sem problemas de acessibilidade no tema ${tema}`, async ({ page }) => {
    await page.goto('/');
    await page.evaluate((t) => (document.documentElement.dataset.tema = t), tema);
    await page.waitForTimeout(500); // espera a transição de cor terminar
    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(resultado.violations).toEqual([]);
  });
}

test('não embute arquivos como data: URI (a política de segurança bloquearia)', async ({ page }) => {
  await page.goto('/');
  const folhas = await page.locator('link[rel="stylesheet"]').evaluateAll((ls) => ls.map((l) => (l as HTMLLinkElement).href));
  for (const href of folhas) {
    const css = await (await page.request.get(href)).text();
    expect(css).not.toContain('url(data:');
  }
});
