import { describe, it, expect, beforeAll } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { gerarRelatorio } from '../../src/pdf/relatorio';
import { RESSALVA, resumo, conteudoDeclarante, conferirAssinaturaDeclarante } from '../../src/model';
import { RAIZ, fontes, foto, logo, vistoriaExemplo } from './fixture';

const SAIDA = resolve(RAIZ, 'tests/saida');

async function texto(bytes: ArrayBuffer): Promise<{ paginas: number; txt: string }> {
  const pdf = await getDocument({ data: new Uint8Array(bytes), useSystemFonts: false }).promise;
  let txt = '';
  for (let p = 1; p <= pdf.numPages; p++) {
    const c = await pdf.getPage(p).then(pg => pg.getTextContent());
    txt += c.items.map(i => ('str' in i ? i.str : '')).join(' ') + '\n';
  }
  return { paginas: pdf.numPages, txt: txt.replace(/\s+/g, ' ') };
}

function gerar(interno: boolean, v = vistoriaExemplo()) {
  return gerarRelatorio(v, { interno, fontes: fontes(), fotos: [foto(0), foto(1), foto(2)], logo: logo() });
}

describe('relatório PDF', () => {
  let cli: { paginas: number; txt: string }, int: { paginas: number; txt: string };
  beforeAll(async () => {
    mkdirSync(SAIDA, { recursive: true });
    const a = gerar(false).output('arraybuffer'), b = gerar(true).output('arraybuffer');
    writeFileSync(resolve(SAIDA, 'cliente.pdf'), new Uint8Array(a));
    writeFileSync(resolve(SAIDA, 'interno.pdf'), new Uint8Array(b));
    cli = await texto(a); int = await texto(b);
  });

  it('tem cabeçalho, título, rodapé e numeração de páginas', () => {
    expect(cli.txt).toContain('COMPANHIA DE SANEAMENTO BÁSICO DO ESTADO DE SÃO PAULO');
    expect(cli.txt).toContain('Companhia de Saneamento Básico do Estado de São Paulo – Sabesp');
    expect(cli.txt).toContain('Divisão de Manutenção e Serviços São José dos Campos – OVMS');
    expect(cli.txt).toContain('www.sabesp.com.br');
    expect(cli.txt).toContain('RELATÓRIO DE VISTORIA PRELIMINAR DE SINISTRO');
    expect(cli.txt).toContain('OS nº 2637881286 – Vistoria em 18/12/2026');
    expect(cli.txt).toContain('Av. Heitor Villa Lobos, 1229');
    expect(cli.txt).toContain(`Página ${cli.paginas} de ${cli.paginas}`);
  });

  it('traz a idade e o estado de conservação do imóvel', () => {
    expect(cli.txt).toContain('Idade do imóvel aproximadamente 25 anos');
    expect(cli.txt).toContain('Estado de conservação Regular');
  });

  it('traz a soleira com o desnível em metros', () => {
    expect(cli.txt).toContain('Abaixo do nível da via (soleira negativa) – desnível de 0,35 m');
  });

  it('escreve m² e outros caracteres Unicode (C-01)', () => {
    expect(cli.txt).toContain('14 m²');
    expect(cli.txt).toContain('Chácaras');
  });

  it('o PDF do cliente nunca traz a avaliação interna', () => {
    expect(cli.txt).not.toMatch(/AVALIAÇÃO PRELIMINAR/);
    expect(cli.txt).not.toContain('Levantar OS de desobstrução');
    expect(cli.txt).not.toContain('VIA INTERNA');
    expect(cli.txt).not.toContain('nexo causal');
  });

  it('o interno traz a avaliação como última seção e mantém a numeração (C-09)', () => {
    expect(int.txt).toContain('VIA INTERNA – NÃO ENCAMINHAR AO DECLARANTE');
    const nums = (t: string) => [...t.matchAll(/(\d+)\. (IDENTIFICAÇÃO|DECLARANTE|IMÓVEL|OCORRÊNCIA INFORMADA|CONSTATAÇÕES DA VISTORIA|DANOS ALEGADOS E VERIFICADOS|REGISTRO FOTOGRÁFICO|ORIENTAÇÕES AO DECLARANTE|AVALIAÇÃO PRELIMINAR \(USO INTERNO\))/g)].map(m => m[0]);
    const c = nums(cli.txt), i = nums(int.txt);
    expect(i.slice(0, c.length)).toEqual(c);
    expect(i[i.length - 1]).toBe(`${c.length + 1}. AVALIAÇÃO PRELIMINAR (USO INTERNO)`);
  });

  it('termina com a ressalva, a data por extenso e as assinaturas', () => {
    for (const t of [cli.txt, int.txt]) {
      expect(t).toContain(RESSALVA.slice(0, 60));
      expect(t).toContain('São José dos Campos, 18 de dezembro de 2026.');
      expect(t).toContain('Eng. Fulano de Tal');
      expect(t).not.toContain('CREA');
      expect(t).toContain('Assinado na tela em 18/12/2026 09:42');
    }
  });

  it('preexistentes saem como não decorrentes do evento', () => {
    expect(cli.txt).toContain('Condições preexistentes observadas (não decorrentes do evento informado):');
  });

  it('fotos com legenda, data e coordenadas', () => {
    expect(cli.txt).toContain('Foto 1 – Vista geral da garagem com piso afundado');
    expect(cli.txt).toContain('18/12/2026 09:20 · -23.18912, -45.88412');
    expect(cli.txt).toContain('Foto 3');
  });

  it('registra "Não assinou: motivo" e não usa a assinatura do declarante', async () => {
    const v = vistoriaExemplo();
    v.f.nass = true; v.f.nmot = 'recusou-se';
    const t = await texto(gerar(false, v).output('arraybuffer'));
    expect(t.txt).toContain('Não assinou: recusou-se');
    expect(t.txt).not.toContain('Assinado na tela em 18/12/2026 09:42');
  });

  it('omite a assinatura do declarante quando os dados mudaram depois dela (C-10)', async () => {
    const v = vistoriaExemplo();
    expect(v.sig.sd!.hash).toBe(resumo(conteudoDeclarante(v)));
    v.danos[0].qtd = '20 m²';
    expect(conferirAssinaturaDeclarante(v)).toBe(true);
    const t = await texto(gerar(false, v).output('arraybuffer'));
    expect(t.txt).not.toContain('Assinado na tela em 18/12/2026 09:42');
  });

  it('campos vazios não aparecem e seções vazias somem', async () => {
    const v = vistoriaExemplo();
    v.danos = []; v.f.pre = ''; v.f.prot = '';
    const t = await texto(gerar(false, v).output('arraybuffer'));
    expect(t.txt).not.toContain('DANOS ALEGADOS');
    expect(t.txt).not.toContain('Protocolo do sinistro');
  });

  it('não quebra com emoji no texto', async () => {
    const v = vistoriaExemplo();
    v.f.obs = 'Tudo ok 👍 com o cliente';
    const t = await texto(gerar(false, v).output('arraybuffer'));
    expect(t.txt).toContain('Tudo ok com o cliente');
  });
});
