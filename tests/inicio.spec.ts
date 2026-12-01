import { test, expect } from '@playwright/test';

// Página inicial: o trilho de teclas acende a tecla da seção que a âncora abriu, em tela baixa e em tela alta (antes, numa
// tela alta, uma seção mais baixa que meia tela deixava acesa a seguinte: #p5 acendia o 6).
// a página inicial lê muitas análises e, no servidor de desenvolvimento, leva alguns segundos para abrir: com vários
// navegadores ao mesmo tempo, 30 s não bastam
test.describe.configure({ timeout: 90_000 });

const SECOES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'plenario'];

for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 1600 }]) {
  test(`trilho de teclas: cada âncora acende a própria tecla (${viewport.width}×${viewport.height})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const id of SECOES) {
      await page.evaluate((i) => { location.hash = i; }, id);
      // a 1ª âncora espera a hidratação, que no WebKit sob carga passa dos 5 s
      await expect(page.locator('.indice-teclas a[aria-current="true"]'), `#${id}`).toHaveAttribute('href', `#${id}`, { timeout: 20_000 });
    }
  });
}

test('seção 5: as pílulas de ano trocam só as barras', async ({ page }) => {
  await page.goto('/#p5', { waitUntil: 'networkidle' });
  const secao = page.locator('#p5');
  const manchete = await secao.locator('.vt-manchete').innerText();
  const cartao = await secao.locator('aside.caso h3').innerText();
  // a tecla acesa no trilho só aparece depois que o React hidratou a página: antes disso, o clique pode se perder
  await expect(page.locator('.indice-teclas a[aria-current="true"]')).toHaveAttribute('href', '#p5', { timeout: 20_000 });
  await secao.locator('.faixa label', { hasText: '2022' }).click();
  await expect(secao.getByRole('radio', { name: '2022' })).toBeChecked();
  await expect(secao.getByRole('img', { name: /deputado federal 2022/ })).toBeVisible();
  await expect(secao.getByRole('img', { name: /deputado federal 2026/ })).toBeHidden();
  expect(await secao.locator('.vt-manchete').innerText()).toBe(manchete);
  expect(await secao.locator('aside.caso h3').innerText()).toBe(cartao);
});

test('seção 6: as pílulas de ano trocam os dois gráficos e a frase de comparação juntos', async ({ page }) => {
  await page.goto('/#p6', { waitUntil: 'networkidle' });
  const secao = page.locator('#p6');
  const manchete = await secao.locator('.vt-manchete').innerText();
  await expect(page.locator('.indice-teclas a[aria-current="true"]')).toHaveAttribute('href', '#p6', { timeout: 20_000 });
  const visivel = () => secao.locator('.abas-painel:visible');
  const frase2026 = await visivel().locator('.il-comparacao').innerText();
  await expect(secao.getByRole('img', { name: /deputado federal 2026, de −100 a \+100, em cinco grupos/ })).toBeVisible();
  await expect(secao.getByRole('img', { name: /cada estado, deputado federal 2026/ })).toBeVisible();
  await secao.locator('.faixa label', { hasText: '2018' }).click();
  await expect(secao.getByRole('radio', { name: '2018' })).toBeChecked();
  // os dois gráficos do ano novo aparecem, os de 2026 somem, e a frase muda junto
  await expect(secao.getByRole('img', { name: /deputado federal 2018, de −100 a \+100, em cinco grupos/ })).toBeVisible();
  await expect(secao.getByRole('img', { name: /cada estado, deputado federal 2018/ })).toBeVisible();
  await expect(secao.getByRole('img', { name: /cada estado, deputado federal 2026/ })).toBeHidden();
  expect(await visivel().locator('.il-comparacao').innerText()).not.toBe(frase2026);
  // a manchete é da série inteira e não muda com o ano
  expect(await secao.locator('.vt-manchete').innerText()).toBe(manchete);
});

test('seção 7: as pílulas de ano trocam a régua dos cargos e a frase, e as barras ficam', async ({ page }) => {
  await page.goto('/#p7', { waitUntil: 'networkidle' });
  const secao = page.locator('#p7');
  const manchete = await secao.locator('.vt-manchete').innerText();
  await expect(page.locator('.indice-teclas a[aria-current="true"]')).toHaveAttribute('href', '#p7', { timeout: 20_000 });
  await expect(secao.getByRole('img', { name: /Viés médio dos votos por cargo, seis estados, 2026/ })).toBeVisible();
  const frase = await secao.locator('.abas-painel:visible .il-comparacao').innerText();
  await secao.locator('.faixa label', { hasText: '2022' }).click();
  await expect(secao.getByRole('radio', { name: '2022' })).toBeChecked();
  await expect(secao.getByRole('img', { name: /Viés médio dos votos por cargo, seis estados, 2022/ })).toBeVisible();
  await expect(secao.getByRole('img', { name: /Viés médio dos votos por cargo, seis estados, 2026/ })).toBeHidden();
  expect(await secao.locator('.abas-painel:visible .il-comparacao').innerText()).not.toBe(frase);
  // as barras das faixas e a manchete são da série inteira
  await expect(secao.getByRole('img', { name: /Parte dos votos para deputado federal/ })).toBeVisible();
  expect(await secao.locator('.vt-manchete').innerText()).toBe(manchete);
});
