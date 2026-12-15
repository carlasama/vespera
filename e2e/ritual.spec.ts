import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Terça, 15 de dezembro de 2026.
const em = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m);

async function semProblemasDeAcessibilidade(page: Page) {
  await page.waitForTimeout(450); // transições de cor
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
}

async function irPara(page: Page, quando: Date) {
  await page.clock.setFixedTime(quando);
  await page.goto('/');
}

async function completarComeco(page: Page) {
  await page.getByRole('button', { name: 'Treinar de manhã' }).click();
  await expect(page.getByText('Só chegar na academia já conta.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByRole('heading', { name: 'Monte seu plano' })).toBeVisible();
  await expect(page.getByLabel('Quando…')).toHaveValue('o alarme tocar');
  await page.getByRole('button', { name: 'visto a roupa de treino' }).click();
  await expect(page.getByLabel('então eu…')).toHaveValue('visto a roupa de treino');
  await page.getByRole('button', { name: 'Esse é o plano' }).click();

  await expect(page.getByRole('heading', { name: 'O que dá pra deixar pronto hoje?' })).toBeVisible();
  await page.getByLabel('Outro item').fill('Café programado');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByRole('button', { name: 'Começar hoje à noite' }).click();
  // Espera o hábito ser salvo antes de qualquer mudança de hora.
  await expect(page.getByRole('heading', { name: 'Sua primeira véspera' })).toBeVisible();
}

test('o começo leva à primeira véspera, em 3 telas', async ({ page }) => {
  await irPara(page, em(15, 14));
  await semProblemasDeAcessibilidade(page);
  await completarComeco(page);
  await expect(page.getByRole('heading', { name: 'Sua primeira véspera' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'noite');
  await expect(page.getByRole('list', { name: 'Checklist da véspera' }).getByRole('button')).toHaveCount(4);
});

test('ritual da noite: checklist, fui deitar e plano de deitar mais cedo', async ({ page }) => {
  await irPara(page, em(15, 14));
  await completarComeco(page);
  await irPara(page, em(15, 21, 40));

  await expect(page.getByText('Terça · 21h40')).toBeVisible();
  await expect(page.getByText('Hora de deitar: 22h30')).toBeVisible();
  await semProblemasDeAcessibilidade(page);

  const itens = page.getByRole('list', { name: 'Checklist da véspera' }).getByRole('button');
  for (let i = 0; i < 4; i++) await itens.nth(i).click(); // 1 toque por item
  await expect(page.getByText('Tudo pronto.')).toBeVisible();

  await page.getByRole('button', { name: 'Fui deitar' }).click();
  await expect(page.getByRole('heading', { name: /Tudo pronto\.\s*Boa noite\./ })).toBeVisible();
  await expect(page.getByText(/Deitou às 21h40/)).toBeVisible();
  await semProblemasDeAcessibilidade(page);

  await expect(page.getByText('até 21h45')).toBeVisible();
  await page.getByRole('button', { name: 'Sim, aos poucos' }).click();
  await expect(page.getByRole('button', { name: 'Sim, aos poucos' })).toBeHidden();

  // Reabrir o app na mesma noite mantém o registro.
  await page.reload();
  await expect(page.getByRole('heading', { name: /Boa noite/ })).toBeVisible();
});

test('de manhã: "Fiz" em 1 toque, com desfazer', async ({ page }) => {
  await irPara(page, em(15, 14));
  await completarComeco(page);
  await irPara(page, em(16, 6, 10));

  await expect(page.getByText('Seu plano: quando o alarme tocar às 6h00,')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Então: visto a roupa de treino.' })).toBeVisible();
  await expect(page.getByText('Só chegar na academia já conta.')).toBeVisible();
  await semProblemasDeAcessibilidade(page);

  await page.getByRole('button', { name: /^Fiz/ }).click();
  await expect(page.getByRole('heading', { name: 'Feito.' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'dia');
  await semProblemasDeAcessibilidade(page);

  await page.getByRole('button', { name: 'Toquei sem querer: desfazer' }).click();
  await expect(page.getByRole('button', { name: /^Fiz/ })).toBeVisible();
});

test('de manhã: "Hoje não deu" é neutro e o motivo é opcional', async ({ page }) => {
  await irPara(page, em(15, 14));
  await completarComeco(page);
  await irPara(page, em(16, 7));

  await page.getByRole('button', { name: 'Hoje não deu' }).click();
  await expect(page.getByRole('heading', { name: 'Tudo bem. Anotado.' })).toBeVisible();
  await semProblemasDeAcessibilidade(page);
  await page.getByRole('button', { name: 'Dormi mal' }).click();
  await expect(page.getByRole('heading', { name: 'Hoje não deu. Anotado.' })).toBeVisible();

  // "Preparar agora" abre a véspera de amanhã antes da hora.
  await page.getByRole('button', { name: 'Preparar agora' }).click();
  await expect(page.getByRole('heading', { name: 'Deixa a manhã pronta' })).toBeVisible();
});

test('funciona sem internet depois da primeira visita', async ({ page, context }) => {
  await irPara(page, em(15, 14));
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated');
  await page.reload(); // a página passa a ser controlada pelo service worker
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Qual hábito vem primeiro?' })).toBeVisible();
  await completarComeco(page);
  await expect(page.getByRole('heading', { name: 'Sua primeira véspera' })).toBeVisible();
});
