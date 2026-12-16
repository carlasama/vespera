import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

// Terça, 15 de dezembro de 2026.
export const em = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m);

export async function semProblemasDeAcessibilidade(page: Page) {
  await page.waitForTimeout(450); // transições de cor
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
}

export async function irPara(page: Page, quando: Date) {
  await page.clock.setFixedTime(quando);
  await page.goto('/');
}

export async function completarComeco(page: Page) {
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
