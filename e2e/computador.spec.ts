import { expect, test } from '@playwright/test';
import { completarComeco, em, irPara, semProblemasDeAcessibilidade } from './apoio';

test.describe('no computador', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test('a noite mostra o checklist e o castelo lado a lado, com "Fui deitar" sem rolar', async ({ page }) => {
    await irPara(page, em(15, 14));
    await completarComeco(page);
    await irPara(page, em(15, 21, 40));

    const checklist = page.getByRole('list', { name: 'Checklist da véspera' });
    const castelo = page.getByRole('complementary', { name: 'Seu castelo' });
    await expect(castelo).toBeVisible();
    await expect(castelo.getByText('Dia 1 de 66')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fui deitar' })).toBeInViewport({ ratio: 1 });

    // Foco + contexto: o castelo fica à direita do checklist, não embaixo.
    const a = (await checklist.boundingBox())!;
    const b = (await castelo.boundingBox())!;
    expect(b.x).toBeGreaterThan(a.x + a.width);
    await semProblemasDeAcessibilidade(page);
  });

  test('o momento põe o "Fiz" como palco, sem rolar, e o castelo como contexto', async ({ page }) => {
    await irPara(page, em(15, 14));
    await completarComeco(page);
    await irPara(page, em(16, 6, 10));

    const fiz = page.getByRole('button', { name: /^Fiz/ });
    await expect(fiz).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Hoje não deu' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('complementary', { name: 'Seu castelo' })).toBeVisible();
    const titulo = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    const botao = (await fiz.boundingBox())!;
    expect(botao.x).toBeGreaterThan(titulo.x + titulo.width / 2);
    await semProblemasDeAcessibilidade(page);
  });

  test('o começo mostra o plano se montando ao lado de cada passo, com o botão sem rolar', async ({ page }) => {
    await irPara(page, em(15, 14));
    const rascunho = page.getByRole('complementary', { name: 'Seu plano até aqui' });
    await expect(rascunho).toBeVisible();
    await page.getByRole('button', { name: 'Treinar de manhã' }).click();
    await expect(rascunho.getByText('Treinar de manhã')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continuar' })).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(rascunho.getByText(/Quando o alarme tocar às 6h00/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Esse é o plano' })).toBeInViewport({ ratio: 1 });

    // Foco + contexto: o rascunho fica à direita do formulário, não embaixo.
    const a = (await page.getByLabel('Quando…').boundingBox())!;
    const b = (await rascunho.boundingBox())!;
    expect(b.x).toBeGreaterThan(a.x + a.width);
    await semProblemasDeAcessibilidade(page);
  });

  test('boa noite, feito e "hoje não deu" ganham o castelo ao lado, com as ações sem rolar', async ({ page }) => {
    await irPara(page, em(15, 14));
    await completarComeco(page);
    await irPara(page, em(15, 21, 40));
    await page.getByRole('button', { name: 'Fui deitar' }).click();
    await expect(page.getByRole('heading', { name: /Boa noite/ })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Seu castelo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sim, aos poucos' })).toBeInViewport({ ratio: 1 });
    await semProblemasDeAcessibilidade(page);

    await irPara(page, em(16, 6, 10));
    await page.getByRole('button', { name: /^Fiz/ }).click();
    await expect(page.getByRole('heading', { name: 'Feito.' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Seu castelo' }).getByText('1 janela acesa')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preparar agora' })).toBeInViewport({ ratio: 1 });
    await semProblemasDeAcessibilidade(page);

    await page.getByRole('button', { name: 'Toquei sem querer: desfazer' }).click();
    await page.getByRole('button', { name: 'Hoje não deu' }).click();
    await expect(page.getByRole('heading', { name: 'Tudo bem. Anotado.' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Seu castelo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fechar sem dizer' })).toBeInViewport({ ratio: 1 });
    await semProblemasDeAcessibilidade(page);
  });
});

test('no celular, a noite cabe com "Fui deitar" sem rolar e sem o castelo', async ({ page }) => {
  await irPara(page, em(15, 14));
  await completarComeco(page);
  await irPara(page, em(15, 21, 40));
  await expect(page.getByRole('button', { name: 'Fui deitar' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('complementary', { name: 'Seu castelo' })).toBeHidden();
});
