/* Geração do relatório em PDF (cliente e interno).
   Função pura: recebe a vistoria, as fotos já em bytes, o logo e as fontes. Roda no navegador e no Node (testes). */
import { jsPDF } from 'jspdf';
import { autoTable, type UserOptions } from 'jspdf-autotable';
import {
  CHK, RESSALVA, br, dataHora, endereco, extenso, naturezas, assinaturaDeclaranteValida, soleiraTexto,
  type Assinatura, type Vistoria,
} from '../model';

export interface Fontes {
  /** nome da família registrada no PDF */
  nome: string;
  /** TTF em base64 */
  regular: string;
  bold: string;
  italic?: string;
}
export interface Imagem { data: Uint8Array | string; fmt: 'JPEG' | 'PNG'; w: number; h: number }
export interface OpcoesPdf {
  interno: boolean;
  fontes: Fontes;
  /** fotos na mesma ordem de `v.fotos` */
  fotos: (Imagem | null)[];
  logo?: Imagem | null;
}

/* Cabeçalho e rodapé do modelo oficial da OVMS (o mesmo das notas técnicas e dos relatórios fotográficos). */
const TITULO = 'RELATÓRIO DE VISTORIA PRELIMINAR DE SINISTRO';
const CAB1 = 'COMPANHIA DE SANEAMENTO BÁSICO DO ESTADO DE SÃO PAULO';
const RODAPE = [
  'Companhia de Saneamento Básico do Estado de São Paulo – Sabesp',
  'Divisão de Manutenção e Serviços São José dos Campos – OVMS',
  'Av. Heitor Villa Lobos, 1229 – Vila Ema – CEP 12.243-260 – São José dos Campos – SP',
  'www.sabesp.com.br',
];
/** ciano Sabesp do modelo (títulos, cabeçalho e rodapé) */
const CIANO: [number, number, number] = [0x12, 0xd0, 0xff];
/** ciano mais escuro do modelo, para o subtítulo do cabeçalho */
const CIANO_ESC: [number, number, number] = [0x00, 0xa5, 0xe4];

/** Tira só o que nenhuma fonte de texto desenha (emoji, seletores de variação). O resto vai como foi digitado. */
export const limpar = (s: unknown) =>
  String(s ?? '').replace(/[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D]/gu, '').replace(/\r\n?/g, '\n');

const fmtImg = (data: string): 'PNG' | 'JPEG' => (data.startsWith('data:image/png') ? 'PNG' : 'JPEG');

export function gerarRelatorio(v: Vistoria, o: OpcoesPdf): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const FN = o.fontes.nome;
  doc.addFileToVFS(`${FN}-r.ttf`, o.fontes.regular);
  doc.addFont(`${FN}-r.ttf`, FN, 'normal');
  doc.addFileToVFS(`${FN}-b.ttf`, o.fontes.bold);
  doc.addFont(`${FN}-b.ttf`, FN, 'bold');
  doc.addFileToVFS(`${FN}-i.ttf`, o.fontes.italic ?? o.fontes.regular);
  doc.addFont(`${FN}-i.ttf`, FN, 'italic');
  doc.setFont(FN, 'normal');
  doc.setTextColor(20);
  doc.setProperties({ title: 'Relatório de Vistoria Preliminar de Sinistro' + (v.f.os ? ' – OS ' + v.f.os : ''), creator: 'Vistoria Preliminar OVMS' });

  const f = v.f;
  const W = 210, H = 297, M = 18, CW = W - 2 * M, TOP = 34, BOT = H - 30;
  let y = TOP, n = 0;
  const need = (h: number) => { if (y + h > BOT) { doc.addPage(); y = TOP; } };
  const sec = (t: string) => {
    need(16); y += 4; n++;
    doc.setFont(FN, 'bold'); doc.setFontSize(11); doc.setTextColor(...CIANO); doc.text(`${n}. ${t}`, M, y); doc.setTextColor(20); y += 2.5;
  };
  const para = (t: string, sz = 9.5, st: 'normal' | 'bold' | 'italic' = 'normal') => {
    t = limpar(t).trim(); if (!t) return;
    doc.setFont(FN, st); doc.setFontSize(sz);
    const lh = sz * 0.42;
    for (const ln of doc.splitTextToSize(t, CW) as string[]) { need(lh); doc.text(ln, M, y + lh * 0.8); y += lh; }
    y += 2;
  };
  const T: UserOptions = {
    theme: 'grid',
    styles: { font: FN, fontSize: 9, textColor: 20, lineColor: 140, lineWidth: 0.15, cellPadding: 1.6, overflow: 'linebreak' },
    headStyles: { fillColor: [255, 255, 255], textColor: CIANO, fontStyle: 'bold' },
    margin: { left: M, right: M, top: TOP, bottom: H - BOT },
  };
  const fim = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const kv = (rows: [string, string][]) => {
    const body = rows.filter(r => r[1] && String(r[1]).trim()).map(r => r.map(limpar));
    if (!body.length) return false;
    autoTable(doc, { ...T, startY: y + 1, body, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 } } });
    y = fim() + 4; return true;
  };
  const tbl = (head: string[], body: (string | number)[][], cs: UserOptions['columnStyles'] = {}) => {
    autoTable(doc, { ...T, startY: y + 1, head: [head], body: body.map(r => r.map(limpar)), columnStyles: cs });
    y = fim() + 4;
  };

  /* o título e a OS vão no cabeçalho de todas as páginas (fim da função) */
  const sub = limpar([f.os && 'OS nº ' + f.os, f.dtv && 'Vistoria em ' + br(f.dtv)].filter(Boolean).join(' – '));
  if (o.interno) { doc.setFont(FN, 'bold'); doc.setFontSize(9.5); doc.text('VIA INTERNA – NÃO ENCAMINHAR AO DECLARANTE', W / 2, y, { align: 'center' }); y += 5; }

  /* 1. Identificação */
  const vistTxt = [v.vist.nome, v.vist.registro].filter(Boolean).join(' – ');
  const ident: [string, string][] = [
    ['Ordem de Serviço', f.os], ['Protocolo do sinistro', f.prot],
    ['Data e hora da vistoria', [br(f.dtv), f.hrv].filter(Boolean).join(' às ')],
    ['Data da ocorrência informada', br(f.dto)], ['Vistoriador', vistTxt], ['Equipe Sabesp presente', f.acomp],
  ];
  if (ident.some(r => r[1])) { sec('IDENTIFICAÇÃO'); kv(ident); }

  /* 2. Declarante */
  const decl: [string, string][] = [
    ['Nome', f.dnome], ['Documento', f.ddoc], ['Telefone', f.dtel], ['E-mail', f.demail],
    ['Vínculo com o imóvel', f.dvinc], ['Código do cliente / titular', f.dtit],
  ];
  if (decl.some(r => r[1])) { sec('DECLARANTE'); kv(decl); }

  /* 3. Imóvel */
  const imov: [string, string][] = [['Endereço', endereco(f)], ['Uso', f.uso], ['Tipologia', f.tip], ['Soleira em relação à via', soleiraTexto(f)]];
  if (imov.some(r => r[1])) { sec('IMÓVEL'); kv(imov); }

  /* 4. Ocorrência */
  const nats = naturezas(v);
  if (nats.length || f.oss || f.relato.trim()) {
    sec('OCORRÊNCIA INFORMADA');
    kv([['Natureza', nats.join('; ')], ['OS relacionadas', f.oss]]);
    if (f.relato.trim()) { para('Relato do declarante:', 9.5, 'bold'); para(f.relato); }
  }

  /* 5. Constatações */
  const cr = CHK.map(c => [c.t, v.chk[c.t] ?? '']).filter(r => r[1]);
  if (cr.length || f.desc.trim()) {
    sec('CONSTATAÇÕES DA VISTORIA');
    if (cr.length) tbl(['Item verificado', 'Situação'], cr, { 1: { cellWidth: 38 } });
    para(f.desc);
  }

  /* 6. Danos */
  if (v.danos.length || f.pre.trim()) {
    sec('DANOS ALEGADOS E VERIFICADOS');
    if (v.danos.length) tbl(['Nº', 'Tipo', 'Local', 'Descrição', 'Qtd./medida', 'Situação'],
      v.danos.map((d, i) => [i + 1, d.cat.replace(/ \(.*\)/, ''), d.loc, d.des, d.qtd, d.sit]),
      { 0: { cellWidth: 9, halign: 'center' }, 1: { cellWidth: 22 }, 2: { cellWidth: 28 }, 4: { cellWidth: 24 }, 5: { cellWidth: 26 } });
    if (f.pre.trim()) { para('Condições preexistentes observadas (não decorrentes do evento informado):', 9.5, 'bold'); para(f.pre); }
  }

  /* 7. Fotos: duas colunas; foto em pé ocupa até 4:3 na vertical */
  const fotos = v.fotos.map((m, i) => ({ m, img: o.fotos[i] })).filter(x => x.img) as { m: Vistoria['fotos'][number]; img: Imagem }[];
  if (fotos.length) {
    sec('REGISTRO FOTOGRÁFICO'); y += 2;
    const gap = 6, gw = (CW - gap) / 2, maxH = gw * 4 / 3;
    const caixa = (img: Imagem) => { let w = gw, h = gw * img.h / img.w; if (h > maxH) { h = maxH; w = h * img.w / img.h; } return { w, h }; };
    const legenda = (i: number, m: Vistoria['fotos'][number]) => {
      doc.setFont(FN, 'normal'); doc.setFontSize(8.5);
      const cap = doc.splitTextToSize(limpar(`Foto ${i + 1}${m.leg.trim() ? ' – ' + m.leg.trim() : ''}`), gw) as string[];
      const meta = [dataHora(m.em), m.lat != null && m.lng != null ? `${m.lat.toFixed(5)}, ${m.lng.toFixed(5)}` : ''].filter(Boolean).join(' · ');
      return { cap, meta, h: cap.length * 3.6 + (meta ? 3.2 : 0) + 2 };
    };
    for (let i = 0; i < fotos.length; i += 2) {
      const par = fotos.slice(i, i + 2).map((x, k) => ({ ...x, k: i + k, cx: caixa(x.img), lg: legenda(i + k, x.m) }));
      const ih = Math.max(...par.map(p => p.cx.h));
      const lh = Math.max(...par.map(p => p.lg.h));
      need(ih + lh + 3);
      par.forEach((p, c) => {
        const x = M + c * (gw + gap);
        doc.addImage(p.img.data, p.img.fmt, x + (gw - p.cx.w) / 2, y + (ih - p.cx.h), p.cx.w, p.cx.h, undefined, 'FAST');
        doc.setFont(FN, 'normal'); doc.setFontSize(8.5); doc.setTextColor(20);
        doc.text(p.lg.cap, x, y + ih + 4);
        if (p.lg.meta) { doc.setFontSize(7); doc.setTextColor(90); doc.text(p.lg.meta, x, y + ih + 4 + p.lg.cap.length * 3.6); doc.setTextColor(20); }
      });
      y += ih + lh + 4;
    }
  }

  /* 8. Observações e orientações */
  if (f.obs.trim()) { sec('OBSERVAÇÕES'); para(f.obs); }
  if (f.orInc && f.orTxt.trim()) { sec('ORIENTAÇÕES AO DECLARANTE'); para(f.orTxt); }

  /* fecho */
  y += 2; para(RESSALVA, 8.5, 'italic');
  need(56); y += 4;
  doc.setFont(FN, 'normal'); doc.setFontSize(9.5); doc.text(`São José dos Campos, ${extenso(f.dtv)}.`, M, y); y += 6;
  const sw = (CW - 14) / 2, sy = y;
  const bloco = (x: number, sig: Assinatura | undefined, linhas: string[], nota?: string) => {
    if (sig) {
      const pr = doc.getImageProperties(sig.img);
      let h = 20, w = h * pr.width / pr.height;
      if (w > sw) { w = sw; h = w * pr.height / pr.width; }
      doc.addImage(sig.img, fmtImg(sig.img), x + (sw - w) / 2, sy + 23 - h, w, h);
    }
    doc.setDrawColor(60); doc.setLineWidth(0.2); doc.line(x, sy + 24, x + sw, sy + 24);
    doc.setFontSize(8.5);
    linhas.filter(Boolean).forEach((t, i) => { doc.setFont(FN, i === 0 ? 'bold' : 'normal'); doc.text(limpar(t), x + sw / 2, sy + 28 + i * 3.8, { align: 'center' }); });
    if (nota) { doc.setFont(FN, 'normal'); doc.setFontSize(7); doc.setTextColor(90); doc.text(limpar(nota), x + sw / 2, sy + 28 + linhas.filter(Boolean).length * 3.8, { align: 'center' }); doc.setTextColor(20); }
  };
  const sv = v.sig.sv;
  bloco(M, sv, [v.vist.nome || 'Vistoriador', v.vist.registro, v.vist.unidade], sv ? 'Assinado na tela em ' + dataHora(sv.em) : undefined);
  const sdOk = assinaturaDeclaranteValida(v);
  bloco(M + sw + 14, sdOk ? v.sig.sd : undefined,
    [f.dnome || 'Declarante', 'Declarante', f.ddoc ? 'Documento: ' + f.ddoc : '', f.nass ? 'Não assinou' + (f.nmot.trim() ? ': ' + f.nmot.trim() : '') : ''],
    sdOk ? 'Assinado na tela em ' + dataHora(v.sig.sd!.em) : undefined);
  y = sy + 48;

  /* avaliação interna: última seção, para a numeração coincidir com a do PDF do cliente */
  if (o.interno && (f.inexo || f.iporte || f.iobs.trim())) {
    sec('AVALIAÇÃO PRELIMINAR (USO INTERNO)');
    kv([['Indícios de nexo causal', f.inexo], ['Porte estimado', f.iporte]]);
    para(f.iobs);
  }

  /* cabeçalho e rodapé em todas as páginas */
  const tot = doc.getNumberOfPages();
  let lw = 0, lh = 0;
  if (o.logo) { lh = 20; lw = lh * o.logo.w / o.logo.h; if (lw > 20) { lw = 20; lh = lw * o.logo.h / o.logo.w; } }
  for (let p = 1; p <= tot; p++) {
    doc.setPage(p);
    /* cabeçalho: linha da Companhia e título centralizados em ciano, logo à direita */
    if (o.logo) doc.addImage(o.logo.data, o.logo.fmt, W - M - lw, 8, lw, lh, 'logo', 'FAST');
    doc.setTextColor(...CIANO);
    doc.setFont(FN, 'bold'); doc.setFontSize(7); doc.text(CAB1, W / 2, 13.5, { align: 'center' });
    doc.setFontSize(13.5); doc.text(TITULO, W / 2, 20, { align: 'center' });
    if (sub) { doc.setTextColor(...CIANO_ESC); doc.setFont(FN, 'normal'); doc.setFontSize(9); doc.text(sub, W / 2, 25.5, { align: 'center' }); }
    /* rodapé: fio ciano, bloco institucional à esquerda e paginação à direita */
    doc.setDrawColor(...CIANO); doc.setLineWidth(0.35); doc.line(M, H - 24, W - M, H - 24);
    doc.setTextColor(...CIANO); doc.setFont(FN, 'normal'); doc.setFontSize(7.5);
    RODAPE.forEach((t, i) => doc.text(t, M, H - 19.5 + i * 3.3));
    const pg = String(p), tt = String(tot);
    doc.setFontSize(9);
    const partes = [['Página ', 'normal'], [pg, 'bold'], [' de ', 'normal'], [tt, 'bold']] as const;
    const larg = partes.reduce((s, [t, st]) => { doc.setFont(FN, st); return s + doc.getTextWidth(t); }, 0);
    let x = W - M - larg;
    for (const [t, st] of partes) { doc.setFont(FN, st); doc.text(t, x, H - 14.5); x += doc.getTextWidth(t); }
    doc.setTextColor(20);
  }
  return doc;
}
