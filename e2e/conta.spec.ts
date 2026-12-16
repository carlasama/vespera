import { expect, test, type Page } from '@playwright/test';
import { completarComeco, em, irPara, semProblemasDeAcessibilidade } from './apoio';
import { CODIGO_CERTO, NuvemFalsa } from './nuvem-falsa';

const EMAIL = 'pessoa@exemplo.com';

async function entrarNaConta(page: Page, codigo = CODIGO_CERTO) {
  await page.getByLabel('E-mail').fill(EMAIL);
  const enviar = page.getByRole('button', { name: 'Enviar código' });
  await expect(enviar).toBeDisabled(); // sem consentimento, não envia
  await page.getByRole('checkbox', { name: /Tenho 18 anos ou mais e concordo/ }).check();
  await enviar.click();
  await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible();
  await page.getByLabel('Código').fill(codigo);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

test('trocar de celular e entrar de novo traz tudo de volta', async ({ browser }) => {
  const nuvem = new NuvemFalsa();

  // Celular 1: começa sem conta, prepara a véspera e só depois guarda na nuvem.
  const cel1 = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await nuvem.ligar(cel1);
  const a = await cel1.newPage();
  await irPara(a, em(15, 14));
  await completarComeco(a);
  await irPara(a, em(15, 21, 40));
  const itens = a.getByRole('list', { name: 'Checklist da véspera' }).getByRole('button');
  await expect(itens).toHaveCount(4);
  for (const item of await itens.all()) await item.click();
  await a.getByRole('link', { name: 'Guardar na nuvem' }).click();
  await expect(a.getByRole('heading', { name: 'Guardar na nuvem' })).toBeVisible();
  await semProblemasDeAcessibilidade(a);
  await entrarNaConta(a);
  await expect(a.getByRole('heading', { name: 'Sua conta' })).toBeVisible();
  await expect(a.getByText(/Tudo guardado na nuvem/)).toBeVisible();
  await semProblemasDeAcessibilidade(a);
  expect(nuvem.linhas('habits')).toHaveLength(1);
  expect(nuvem.linhas('prep_items')).toHaveLength(4);
  expect(nuvem.linhas('profiles')[0]?.consented_at).toBeTruthy();
  expect(nuvem.linhas('day_logs')[0]?.prepared_item_ids).toHaveLength(4);

  // Depois de ligada, cada toque vai sozinho para a nuvem.
  await a.getByRole('button', { name: 'Voltar' }).click();
  await a.getByRole('button', { name: 'Fui deitar' }).click();
  await expect.poll(() => nuvem.linhas('day_logs')[0]?.went_to_bed_at, { timeout: 5000 }).toBeTruthy();

  // Celular 2: novo, vazio. Entra na mesma conta pelo começo.
  const cel2 = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await nuvem.ligar(cel2);
  const b = await cel2.newPage();
  await irPara(b, em(15, 21, 45));
  await b.getByRole('link', { name: 'Já usa a Véspera em outro aparelho? Entrar' }).click();
  await entrarNaConta(b);
  await expect(b.getByRole('heading', { name: 'Sua conta' })).toBeVisible();
  await b.getByRole('button', { name: 'Voltar' }).click();
  // Já tinha ido deitar no outro celular: abre direto na boa-noite, com o plano certo.
  await expect(b.getByRole('heading', { name: /Boa noite/ })).toBeVisible();
  await expect(b.getByText(/o alarme tocar às 6h00, depois visto a roupa de treino/)).toBeVisible();

  // De manhã, o "Fiz" do celular 2 aparece no celular 1.
  await irPara(b, em(16, 6, 10));
  await b.getByRole('button', { name: /^Fiz/ }).click();
  await expect.poll(() => nuvem.linhas('day_logs').find((l) => l.result === 'fiz'), { timeout: 5000 }).toBeTruthy();
  await irPara(a, em(16, 6, 30));
  await expect(a.getByRole('heading', { name: 'Feito.' })).toBeVisible();

  await cel1.close();
  await cel2.close();
});

test('o código errado explica o que fazer, sem perder o que foi digitado', async ({ page, context }) => {
  const nuvem = new NuvemFalsa();
  await nuvem.ligar(context);
  await irPara(page, em(15, 14));
  await page.getByRole('link', { name: 'Já usa a Véspera em outro aparelho? Entrar' }).click();
  await entrarNaConta(page, '000000');
  await expect(page.getByRole('alert')).toHaveText(/não confere ou já expirou/);
  await expect(page.getByLabel('Código')).toHaveValue('000000');
  await semProblemasDeAcessibilidade(page);
  await page.getByLabel('Código').fill(CODIGO_CERTO);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { name: 'Sua conta' })).toBeVisible();
});

test('sem internet o app segue normal e guarda tudo quando a conexão volta', async ({ page, context }) => {
  const nuvem = new NuvemFalsa();
  await nuvem.ligar(context);
  await irPara(page, em(15, 14));
  await completarComeco(page);
  await page.goto('/#conta');
  await entrarNaConta(page);
  await expect(page.getByText(/Tudo guardado na nuvem/)).toBeVisible();

  await context.setOffline(true);
  await irPara(page, em(15, 21, 40)).catch(() => undefined); // sem internet o app abre do cache
  await page.getByRole('list', { name: 'Checklist da véspera' }).getByRole('button').first().click();
  await page.waitForTimeout(2000);
  expect(nuvem.linhas('day_logs')).toHaveLength(0);

  await context.setOffline(false);
  await expect.poll(() => nuvem.linhas('day_logs').length, { timeout: 5000 }).toBe(1);
});

test('apagar a conta apaga tudo da nuvem e mantém o aparelho funcionando', async ({ page, context }) => {
  const nuvem = new NuvemFalsa();
  await nuvem.ligar(context);
  await irPara(page, em(15, 14));
  await completarComeco(page);
  await page.goto('/#conta');
  await entrarNaConta(page);
  await expect(page.getByText(/Tudo guardado na nuvem/)).toBeVisible();
  expect(nuvem.linhas('habits')).toHaveLength(1);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar meus dados' }).click();
  expect((await download).suggestedFilename()).toMatch(/^vespera-meus-dados-.*\.json$/);

  await page.getByRole('button', { name: 'Apagar conta' }).click();
  await semProblemasDeAcessibilidade(page);
  await page.getByRole('button', { name: 'Apagar de vez' }).click();
  await expect(page.getByRole('heading', { name: 'Guardar na nuvem' })).toBeVisible();
  for (const t of ['profiles', 'habits', 'prep_items', 'day_logs']) expect(nuvem.linhas(t)).toHaveLength(0);
  expect(nuvem.usuarios.size).toBe(0);

  await page.getByRole('button', { name: 'Voltar' }).click();
  await expect(page.getByRole('heading', { name: 'Sua primeira véspera' })).toBeVisible();
});
