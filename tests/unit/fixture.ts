/* Vistoria fictícia, a mesma do roteiro de teste da v1. */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { CHK, novaVistoria, resumo, conteudoDeclarante, type Vistoria } from '../../src/model';
import type { Fontes, Imagem } from '../../src/pdf/relatorio';

export const RAIZ = resolve(__dirname, '../..');
const b64 = (p: string) => readFileSync(resolve(RAIZ, p)).toString('base64');

export const fontes = (): Fontes => ({
  nome: 'DejaVu',
  regular: b64('src/pdf/fonts/DejaVuSansCondensed.ttf'),
  bold: b64('src/pdf/fonts/DejaVuSansCondensed-Bold.ttf'),
  italic: b64('src/pdf/fonts/DejaVuSansCondensed-Oblique.ttf'),
});

export const foto = (n: number): Imagem => ({ data: new Uint8Array(readFileSync(resolve(RAIZ, `tests/fixtures/f${n}.jpg`))), fmt: 'JPEG', w: 1280, h: 960 });
export const logo = (): Imagem | null => {
  const p = resolve(RAIZ, 'assets/logo_sabesp.jpg');
  return existsSync(p) ? { data: new Uint8Array(readFileSync(p)), fmt: 'JPEG', w: 300, h: 368 } : null;
};

/* PNG pequeno com um traço senoidal, só para o teste */
export const ASSINATURA_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAAAAACDjCb1AAAAfElEQVR4nKWSWRLAIAhDc/9Ld3EKZQnpOPVH5YWIKI6fA1N8AoaNcx3WUOnOqQqQDoiciSxzcPCz10w0bx51CNe/V10Ss4hDCl2bJskBgpsBikD5tX3rda/5s6Jy5/2e5K7TR5GvgiAZvo7GeJD6ehIjSni+c45KnbPDQE5LLlzOPSV2iAAAAABJRU5ErkJggg==';

export function vistoriaExemplo(): Vistoria {
  const v = novaVistoria({ nome: 'Eng. Fulano de Tal', registro: '', unidade: 'Sabesp – OVMS' }, new Date('2026-12-18T09:13:00'));
  Object.assign(v.f, {
    os: '2637881286', dnome: 'Maria Aparecida dos Santos', ddoc: '123.456.789-00', dtel: '(12) 99999-0000',
    demail: 'maria@example.com', dvinc: 'Proprietário(a)', dtit: '0123456789',
    end: 'Rua das Chácaras', num: '351', bairro: 'Jardim Oriente', uso: 'Residencial',
    sol: 'Abaixo do nível da via (soleira negativa)', solm: '0,35', idade: '25', cons: 'Regular', inexo: 'Sim', oss: '2637000001',
    relato: 'Na madrugada de 09/09 houve retorno forte de esgoto pela caixa de inspeção do quintal, alagando a garagem e levantando o piso de bloquetes.',
    desc: 'Constatado afundamento do piso intertravado em área aproximada de 14 m² no entorno da caixa de inspeção, cuja tampa não estava vedada. Vestígios de esgoto na junta dos bloquetes.',
    pre: 'Trinca antiga na mureta da escada, com sinais de reparo anterior.',
    iobs: 'Levantar OS de desobstrução da rede no período.',
  });
  v.nat = ['Retorno / refluxo de esgoto'];
  ['Sim', 'Não', 'Não se aplica', 'Sim', 'Não'].forEach((s, i) => (v.chk[CHK[i].t] = s));
  v.danos = [
    { cat: 'Edificação', loc: 'Garagem', des: 'Piso intertravado afundado e desnivelado', qtd: '14 m²', sit: 'Constatado' },
    { cat: 'Edificação', loc: 'Pilar do portão', des: 'Pilar levemente inclinado, ancorado com cabo de aço', qtd: '', sit: 'Constatado' },
  ];
  v.fotos = [
    { id: 'a', leg: 'Vista geral da garagem com piso afundado', w: 1280, h: 960, em: '2026-12-18T09:20:00', lat: -23.18912, lng: -45.88412 },
    { id: 'b', leg: '', w: 1280, h: 960 },
    { id: 'c', leg: '', w: 1280, h: 960 },
  ];
  v.sig.sv = { img: ASSINATURA_PNG, w: 64, h: 16, em: '2026-12-18T09:40:00' };
  v.sig.sd = { img: ASSINATURA_PNG, w: 64, h: 16, em: '2026-12-18T09:42:00', hash: resumo(conteudoDeclarante(v)) };
  return v;
}
