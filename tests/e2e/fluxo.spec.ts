import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const RAIZ = resolve(import.meta.dirname, '../..');
const TELAS = resolve(RAIZ, 'tests/saida/telas');
mkdirSync(TELAS, { recursive: true });
const foto = (n: number) => resolve(RAIZ, `tests/fixtures/f${n}.jpg`);
let k = 0;
const tela = (pg: Page, nome: string) => pg.screenshot({ path: resolve(TELAS, `${String(++k).padStart(2, '0')}-${nome}.png`) });

async function preencher(pg: Page, rotulo: string, valor: string) {
  await pg.getByLabel(rotulo, { exact: true }).fill(valor);
}
async function proximo(pg: Page) { await pg.getByRole('button', { name: 'Próximo' }).click(); }
async function assinar(pg: Page) {
  const c = pg.locator('.sig-canvas');
  await expect(c).toBeVisible();
  await pg.waitForTimeout(300);
  const b = (await c.boundingBox())!;
  await pg.mouse.move(b.x + b.width * 0.15, b.y + b.height * 0.6);
  await pg.mouse.down();
  for (let i = 0; i <= 24; i++) await pg.mouse.move(b.x + b.width * (0.15 + i * 0.028), b.y + b.height * (0.6 - 0.18 * Math.sin(i / 2.2)), { steps: 2 });
  await pg.mouse.up();
  await pg.getByRole('button', { name: 'Confirmar' }).click();
  await expect(c).toHaveCount(0);
}

test('vistoria completa no celular: preencher, assinar, gerar PDF, reabrir', async ({ page: pg }) => {
  const erros: string[] = [];
  pg.on('pageerror', e => erros.push(String(e)));

  await pg.goto('./');
  await expect(pg.getByRole('button', { name: 'Nova vistoria' })).toBeVisible();
  await expect(pg.locator('.versao-info')).toHaveText(/^Versão \d+\.\d+ \| Última atualização: \d{2}\/\d{2}\/\d{4}$/);
  await tela(pg, 'lista-vazia');

  // perfil
  await pg.getByRole('link', { name: /Perfil/ }).first().click();
  await preencher(pg, 'Nome', 'Eng. Fulano de Tal');
  await tela(pg, 'perfil');
  await pg.getByRole('link', { name: 'Vistorias' }).click();

  await pg.getByRole('button', { name: 'Nova vistoria' }).click();
  await expect(pg.locator('.etapa-tit')).toHaveText('Identificação');
  await preencher(pg, 'OS da vistoria', '2637881286');
  await expect(pg.getByText('Eng. Fulano de Tal', { exact: true })).toBeVisible();
  await tela(pg, 'etapa1');
  await proximo(pg);

  await preencher(pg, 'Nome completo', 'Maria Aparecida dos Santos');
  await preencher(pg, 'RG ou CPF', '12345678900');
  await preencher(pg, 'Telefone', '12999990000');
  await preencher(pg, 'E-mail', 'maria@example.com');
  await pg.getByRole('radio', { name: 'Proprietário(a)' }).click();
  await expect(pg.getByLabel('RG ou CPF', { exact: true })).toHaveValue('123.456.789-00');
  await expect(pg.getByLabel('Telefone', { exact: true })).toHaveValue('(12) 99999-0000');
  await tela(pg, 'etapa2');
  await proximo(pg);

  await preencher(pg, 'Logradouro', 'Rua das Chácaras');
  await preencher(pg, 'Número', '351');
  await preencher(pg, 'Bairro', 'Jardim Oriente');
  await pg.getByRole('radio', { name: 'Residencial' }).click();
  await preencher(pg, 'Idade aproximada do imóvel (anos)', '25 anos');
  await pg.getByLabel('Número').focus();
  await expect(pg.getByLabel('Idade aproximada do imóvel (anos)')).toHaveValue('25');
  await pg.getByRole('radio', { name: 'Regular' }).click();
  await expect(pg.getByRole('radio', { name: 'Regular' })).toHaveAttribute('aria-checked', 'true');
  await expect(pg.getByLabel('Desnível entre a soleira e a via (m)')).toBeHidden();
  await pg.getByRole('radio', { name: 'Abaixo do nível da via (soleira negativa)' }).click();
  await preencher(pg, 'Desnível entre a soleira e a via (m)', '0.35');
  await pg.getByLabel('Número').focus();
  await expect(pg.getByLabel('Desnível entre a soleira e a via (m)')).toHaveValue('0,35');
  await pg.getByText('Soleira em relação à via').scrollIntoViewIfNeeded();
  await pg.evaluate(() => scrollBy(0, 120));
  await tela(pg, 'etapa3');
  await proximo(pg);

  await pg.getByRole('checkbox', { name: 'Retorno / refluxo de esgoto' }).click();
  await preencher(pg, 'Relato do declarante', 'Na madrugada de 09/09 houve retorno forte de esgoto pela caixa de inspeção do quintal, alagando a garagem.');
  await tela(pg, 'etapa4');
  await proximo(pg);

  const itens = pg.locator('.checklist .campo');
  await itens.nth(0).getByRole('radio', { name: 'Sim' }).click();
  await itens.nth(1).getByRole('radio', { name: 'Não', exact: true }).click();
  await pg.getByRole('button', { name: 'Vazios: N/A' }).click();
  await expect(itens.nth(2).getByRole('radio', { name: 'N/A' })).toHaveAttribute('aria-checked', 'true');
  await preencher(pg, 'Descrição técnica da vistoria', 'Constatado afundamento do piso intertravado em área de 14 m² no entorno da caixa de inspeção.');
  await tela(pg, 'etapa5');
  await proximo(pg);

  await pg.getByRole('button', { name: 'Adicionar dano' }).click();
  await preencher(pg, 'Local / ambiente', 'Garagem');
  await pg.locator('#d0des').fill('Piso intertravado afundado e desnivelado');
  await preencher(pg, 'Quantidade / medida', '14 m²');
  await tela(pg, 'etapa6');
  await proximo(pg);

  await pg.locator('input[type=file][multiple]').setInputFiles([foto(0), foto(1), foto(2)]);
  await expect(pg.locator('.foto')).toHaveCount(3);
  await pg.getByLabel('Legenda da foto 1').fill('Vista geral da garagem');
  await tela(pg, 'etapa7');
  await proximo(pg);

  await pg.getByRole('radio', { name: 'Sim' }).first().click();
  await preencher(pg, 'Notas internas', 'Levantar OS de desobstrução da rede no período.');
  await tela(pg, 'etapa8');
  await proximo(pg);

  // assinaturas
  await tela(pg, 'etapa9-antes');
  await pg.getByRole('button', { name: 'Assinar', exact: true }).click();
  await tela(pg, 'assinatura');
  await assinar(pg);
  await pg.getByRole('button', { name: 'Mostrar resumo e assinar' }).click();
  await expect(pg.getByRole('heading', { name: 'Confira antes de assinar' })).toBeVisible();
  await tela(pg, 'leitura-declarante');
  await pg.getByRole('button', { name: 'Li e quero assinar' }).click();
  await assinar(pg);
  await expect(pg.locator('.sig-quadro img')).toHaveCount(2);
  await tela(pg, 'etapa9-assinado');

  // alterar dados depois da assinatura invalida a do declarante
  await pg.getByRole('button', { name: /Etapa 9 de 10/ }).click();
  await pg.getByRole('button', { name: /Observações e orientações/ }).click();
  await preencher(pg, 'Observações gerais', 'Cliente orientado.');
  await pg.getByRole('button', { name: 'Próximo' }).click();
  await expect(pg.getByText('Os dados mudaram depois desta assinatura')).toBeVisible();
  await pg.getByRole('button', { name: 'Mostrar resumo e assinar de novo' }).click();
  await pg.getByRole('button', { name: 'Li e quero assinar' }).click();
  await assinar(pg);
  await expect(pg.getByText('Os dados mudaram depois desta assinatura')).toHaveCount(0);
  await proximo(pg);

  // revisão e envio
  await expect(pg.locator('.etapa-tit')).toHaveText('Revisão e envio');
  await expect(pg.locator('.pend.bloq')).toHaveCount(0);
  await tela(pg, 'etapa10');
  // sem opção de e-mail: só gerar e compartilhar (aqui, sem compartilhamento de arquivos, gerar e baixar)
  await expect(pg.getByText('E-mail (assunto e mensagem)')).toHaveCount(0);
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.locator('.cartao').filter({ hasText: 'PDF do cliente' }).getByRole('button', { name: 'Gerar e baixar' }).click()]);
  expect(dl.suggestedFilename()).toBe('Vistoria Preliminar OS 2637881286 - Rua das Chacaras 351.pdf');
  const destino = resolve(RAIZ, 'tests/saida/e2e-cliente.pdf');
  await dl.saveAs(destino);
  expect(readFileSync(destino).subarray(0, 4).toString()).toBe('%PDF');
  const [dli] = await Promise.all([pg.waitForEvent('download'), pg.locator('.cartao').filter({ hasText: 'PDF interno' }).getByRole('button', { name: 'Baixar', exact: true }).click()]);
  await dli.saveAs(resolve(RAIZ, 'tests/saida/e2e-interno.pdf'));

  // recarregar: tudo continua no aparelho
  await pg.reload();
  await expect(pg.locator('.sig-quadro')).toHaveCount(0);
  await expect(pg.locator('.situacao')).toContainText('PDF gerado');
  await pg.getByRole('link', { name: 'Minhas vistorias' }).click();
  await expect(pg.locator('.vcard')).toHaveCount(1);
  await expect(pg.locator('.vcard-os')).toHaveText('OS 2637881286');
  await tela(pg, 'lista');
  expect(erros).toEqual([]);
});

test('abre sem internet depois da primeira visita', async ({ page: pg, context }) => {
  await pg.goto('./');
  await pg.evaluate(async () => { await navigator.serviceWorker.ready; });
  await pg.reload();
  await pg.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await pg.reload();
  await expect(pg.getByRole('button', { name: 'Nova vistoria' })).toBeVisible();
});

test('assinatura com o celular deitado preserva o traço ao girar', async ({ page: pg }) => {
  await pg.goto('./#/perfil');
  await pg.getByRole('button', { name: 'Assinar', exact: true }).click();
  const c = pg.locator('.sig-canvas');
  let b = (await c.boundingBox())!;
  await pg.mouse.move(b.x + 40, b.y + b.height / 2); await pg.mouse.down();
  for (let i = 0; i < 20; i++) await pg.mouse.move(b.x + 40 + i * 12, b.y + b.height / 2 + (i % 2 ? 30 : -30), { steps: 3 });
  await pg.mouse.up();
  // sem tela cheia: evita o aviso do Chrome por cima da área de assinatura
  expect(await pg.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await pg.setViewportSize({ width: 844, height: 390 });
  await pg.waitForTimeout(400);
  b = (await c.boundingBox())!;
  expect(b.width).toBeGreaterThan(600);
  // o traço continua lá depois de girar: Confirmar segue habilitado
  await expect(pg.getByRole('button', { name: 'Confirmar' })).toBeEnabled();
  await tela(pg, 'assinatura-deitado');
  await pg.getByRole('button', { name: 'Confirmar' }).click();
  await pg.setViewportSize({ width: 390, height: 844 });
  await expect(pg.locator('.sig-quadro img')).toBeVisible();
});
