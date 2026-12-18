/* Modelo de dados da vistoria preliminar (v2).
   Os nomes dos campos em `Campos` são os ids da v1, para facilitar a importação de rascunhos. */

export const NAT = [
  'Retorno / refluxo de esgoto',
  'Vazamento de água (rede, ramal ou cavalete)',
  'Falta de água, baixa pressão ou intermitência',
  'Obra ou serviço executado pela Sabesp',
  'Extravasamento de reservatório ou PV',
  'Danos a veículo',
  'Outra',
] as const;

/** Itens da lista de verificação. `esgoto` marca os que só fazem sentido em ocorrências de esgoto. */
export const CHK: { t: string; esgoto?: boolean }[] = [
  { t: 'Caixa de inspeção existente e acessível', esgoto: true },
  { t: 'Tampa da caixa de inspeção vedada', esgoto: true },
  { t: 'Dispositivo antirrefluxo (válvula de retenção) instalado', esgoto: true },
  { t: 'Águas pluviais ligadas ao esgoto', esgoto: true },
  { t: 'Soleira abaixo do nível da via', esgoto: true },
  { t: 'Vestígios do evento no local (marcas, umidade, resíduos)' },
  { t: 'Serviço da Sabesp executado no local ou próximo' },
  { t: 'Anormalidade aparente na rede ou no ramal' },
];
export const CHK_OPC = ['Sim', 'Não', 'Não se aplica', 'Não verificado'] as const;

export const VINCULO = ['Proprietário(a)', 'Inquilino(a)', 'Síndico(a) / administrador(a)', 'Familiar / ocupante', 'Representante', 'Outro'];
export const USO = ['Residencial', 'Comercial', 'Misto', 'Industrial', 'Público', 'Condomínio'];
export const TIPOLOGIA = ['Casa térrea', 'Sobrado', 'Apartamento', 'Edifício', 'Galpão', 'Terreno', 'Outra'];
export const SOLEIRA = ['Acima do nível da via', 'No nível da via', 'Abaixo do nível da via (soleira negativa)'];
export const TIPO_DANO = ['Edificação', 'Conteúdo (móveis, eletrodomésticos)', 'Veículo', 'Despesas (equipamentos, serviços)', 'Outro'];
export const SIT_DANO = ['Constatado', 'Constatado parcialmente', 'Não constatado', 'Preexistente'];
export const NEXO = ['Sim', 'Não', 'Inconclusivo — requer apuração'];
export const PORTE = ['Pequeno', 'Médio', 'Grande'];

export const ORIENTACOES_PADRAO =
  '1. Esta vistoria registra as condições encontradas e o relato do declarante. A responsabilidade será apurada pela Sabesp, que comunicará o resultado ao interessado.\n' +
  '2. Guarde fotos, vídeos, notas fiscais e outros registros dos danos e dos bens atingidos.\n' +
  '3. Se precisar fazer reparos urgentes de segurança ou higiene, fotografe antes e depois e guarde os comprovantes.\n' +
  '4. Se a apuração reconhecer a responsabilidade da Sabesp, a documentação e os orçamentos necessários serão solicitados por carta.';

/** Ressalva final dos dois PDFs. Não é editável pelo usuário. */
export const RESSALVA =
  'Este relatório registra as condições constatadas na vistoria preliminar e as informações prestadas pelo declarante. Não constitui reconhecimento de responsabilidade da Sabesp, que será objeto de apuração técnica e administrativa.';

export const MUNICIPIO_PADRAO = 'São José dos Campos – SP';

export interface Campos {
  os: string; prot: string; dtv: string; hrv: string; dto: string; acomp: string;
  dnome: string; ddoc: string; dtel: string; demail: string; dvinc: string; dtit: string;
  end: string; num: string; comp: string; bairro: string; mun: string; uso: string; tip: string; sol: string;
  nout: string; relato: string; oss: string;
  desc: string; pre: string;
  obs: string; orInc: boolean; orTxt: string;
  inexo: string; iporte: string; iobs: string;
  nass: boolean; nmot: string;
}
export type CampoTexto = { [K in keyof Campos]: Campos[K] extends string ? K : never }[keyof Campos];

export interface Dano { cat: string; loc: string; des: string; qtd: string; sit: string }

export interface FotoMeta {
  id: string;
  leg: string;
  w: number; h: number;
  /** momento da captura (EXIF) ou da inclusão, ISO */
  em?: string;
  lat?: number; lng?: number;
}

export interface Assinatura {
  /** PNG em data URL, recortado ao contorno do traço */
  img: string;
  w: number; h: number;
  /** momento da assinatura, ISO */
  em: string;
  /** resumo do conteúdo que o declarante viu ao assinar */
  hash?: string;
}

export interface Vistoriador { nome: string; registro: string; unidade: string }

export type Status = 'rascunho' | 'pdf' | 'enviada';

export interface Vistoria {
  id: string;
  v: 2;
  criadaEm: string;
  atualizadaEm: string;
  status: Status;
  pdfEm?: string;
  enviadaEm?: string;
  f: Campos;
  nat: string[];
  /** situação de cada item da lista de verificação, pela descrição do item */
  chk: Record<string, string>;
  danos: Dano[];
  fotos: FotoMeta[];
  vist: Vistoriador;
  sig: { sv?: Assinatura; sd?: Assinatura };
  /** assinatura do declarante invalidada porque os dados mudaram depois dela */
  sdInvalida?: boolean;
  mail: { to: string; cc: string; sub: string; body: string; editSub?: boolean; editBody?: boolean };
}

export interface Perfil extends Vistoriador {
  /** assinatura reutilizável do vistoriador (opcional) */
  assinatura?: Assinatura;
}

export const novoId = (): string =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

const pad2 = (n: number) => String(n).padStart(2, '0');
export const hojeISO = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const horaAgora = (d = new Date()) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

export function camposVazios(): Campos {
  return {
    os: '', prot: '', dtv: '', hrv: '', dto: '', acomp: '',
    dnome: '', ddoc: '', dtel: '', demail: '', dvinc: '', dtit: '',
    end: '', num: '', comp: '', bairro: '', mun: MUNICIPIO_PADRAO, uso: '', tip: '', sol: '',
    nout: '', relato: '', oss: '', desc: '', pre: '',
    obs: '', orInc: true, orTxt: ORIENTACOES_PADRAO,
    inexo: '', iporte: '', iobs: '', nass: false, nmot: '',
  };
}

export function novaVistoria(perfil?: Partial<Vistoriador>, agora = new Date()): Vistoria {
  const iso = agora.toISOString();
  const f = camposVazios();
  f.dtv = hojeISO(agora);
  f.hrv = horaAgora(agora);
  return {
    id: novoId(), v: 2, criadaEm: iso, atualizadaEm: iso, status: 'rascunho',
    f, nat: [], chk: {}, danos: [], fotos: [],
    vist: { nome: perfil?.nome ?? '', registro: perfil?.registro ?? '', unidade: perfil?.unidade || 'Sabesp – OVMS' },
    sig: {},
    mail: { to: '', cc: '', sub: '', body: '' },
  };
}

export const novoDano = (): Dano => ({ cat: TIPO_DANO[0], loc: '', des: '', qtd: '', sit: SIT_DANO[0] });

/* ---------- formatação ---------- */

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const br = (iso: string) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
export const extenso = (iso: string) => { const [y, m, d] = (iso || hojeISO()).split('-'); return `${+d} de ${MESES[+m - 1]} de ${y}`; };
/** data e hora locais de um instante ISO: 18/12/2026 09:14 */
export const dataHora = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(+d)) return '';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export const logradouroNum = (f: Campos) => f.end + (f.end && f.num ? ', ' + f.num : '');
export const endereco = (f: Campos) => [logradouroNum(f), f.comp, f.bairro, f.mun].map(s => s.trim()).filter(Boolean).join(' – ');

export const vistoriadorLinha = (v: Vistoriador) => [v.nome, v.registro].filter(Boolean).join(' – ');

export const naturezas = (v: Vistoria) =>
  NAT.filter(t => v.nat.includes(t)).map(t => (t === 'Outra' && v.f.nout.trim() ? 'Outra: ' + v.f.nout.trim() : t));

/** Nome de arquivo só com letras sem acento, números, espaço, ".", "_" e "-". */
export function nomeArquivo(v: Vistoria, interno: boolean): string {
  const f = v.f;
  const base = `Vistoria Preliminar${f.os ? ' OS ' + f.os : ''}${f.end ? ' - ' + f.end + (f.num ? ' ' + f.num : '') : ''}${interno ? ' - interno' : ''}`;
  // sem acentos: alguns navegadores e clientes de e-mail trocam nomes com acento por "download"
  return base.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) + '.pdf';
}

/* ---------- máscaras ---------- */

const digitos = (s: string) => s.replace(/\D/g, '');
/** CPF só quando o texto tem apenas dígitos (e pontuação de CPF). RG fica como foi digitado. */
export function mascaraDoc(s: string): string {
  const t = s.trim();
  if (!/^[\d.\-\s]+$/.test(t)) return t;
  const d = digitos(t);
  if (d.length !== 11) return t;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
export function mascaraTel(s: string): string {
  const t = s.trim();
  let d = digitos(t);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  if (d.length === 9) return `${d.slice(0, 5)}-${d.slice(5)}`;
  if (d.length === 8) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return t;
}
export const emailValido = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/* ---------- assinatura do declarante ---------- */

/** Conteúdo que o declarante lê antes de assinar e que sai no PDF do cliente (sem a parte interna e o e-mail). */
export function conteudoDeclarante(v: Vistoria): string {
  const { inexo: _a, iporte: _b, iobs: _c, nass: _d, nmot: _e, ...f } = v.f;
  return JSON.stringify([f, v.nat, v.chk, v.danos, v.fotos.map(x => [x.id, x.leg]), v.vist]);
}
/** FNV-1a 32 bits, suficiente para perceber mudança de conteúdo. */
export function resumo(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
/** Marca a assinatura do declarante como inválida se o conteúdo mudou depois dela. Devolve true quando acabou de invalidar. */
export function conferirAssinaturaDeclarante(v: Vistoria): boolean {
  const sd = v.sig.sd;
  if (!sd || v.sdInvalida) return false;
  if (sd.hash && sd.hash !== resumo(conteudoDeclarante(v))) { v.sdInvalida = true; return true; }
  return false;
}
export const assinaturaDeclaranteValida = (v: Vistoria) => !!v.sig.sd && !v.sdInvalida && !v.f.nass;

/* ---------- validação antes do PDF ---------- */

export interface Pendencias { bloqueios: string[]; alertas: string[] }
export function validar(v: Vistoria): Pendencias {
  const f = v.f, b: string[] = [], a: string[] = [];
  if (!f.os.trim()) b.push('Informe a OS da vistoria.');
  if (!f.dtv) b.push('Informe a data da vistoria.');
  if (!f.dnome.trim()) b.push('Informe o nome do declarante.');
  if (!f.end.trim() || !f.num.trim()) b.push('Informe o logradouro e o número do imóvel.');
  if (!v.sig.sv) b.push('Falta a assinatura do vistoriador.');
  if (f.demail.trim() && !emailValido(f.demail)) a.push('O e-mail do declarante parece inválido.');
  if (!v.fotos.length) a.push('Nenhuma foto incluída.');
  if (!v.danos.length) a.push('Nenhum dano registrado.');
  if (v.sdInvalida && !f.nass) a.push('Os dados mudaram depois da assinatura do declarante: colha a assinatura de novo.');
  else if (!v.sig.sd && !f.nass) a.push('O declarante não assinou e "Não assinou" não foi marcado.');
  if (f.nass && !f.nmot.trim()) a.push('Informe o motivo de o declarante não ter assinado.');
  return { bloqueios: b, alertas: a };
}

/* ---------- e-mail ---------- */

export function assuntoEmail(v: Vistoria): string {
  const f = v.f;
  return `Relatório de Vistoria Preliminar${f.os ? ' – OS ' + f.os : ''}${f.end ? ' – ' + logradouroNum(f) : ''}`;
}
export function corpoEmail(v: Vistoria): string {
  const f = v.f;
  const ass = [v.vist.nome, 'Divisão de Manutenção e Serviços de São José dos Campos – OVMS', 'Sabesp'].filter(Boolean).join('\n');
  return `${f.dnome ? 'Prezado(a) Sr(a). ' + f.dnome + ',' : 'Prezado(a) Senhor(a),'}\n\n` +
    `Encaminhamos em anexo o Relatório de Vistoria Preliminar realizada em ${br(f.dtv) || '__/__/____'} no imóvel situado à ${endereco(f) || '(endereço)'}${f.os ? ', referente à Ordem de Serviço nº ' + f.os : ''}.\n\n` +
    'O relatório registra as condições constatadas no local e as informações prestadas na ocasião. A ocorrência será analisada pela Sabesp e o resultado da apuração será comunicado oportunamente.\n\n' +
    `Permanecemos à disposição para esclarecimentos.\n\nAtenciosamente,\n\n${ass}`;
}
/** Atualiza assunto e corpo enquanto o usuário não os editou. */
export function atualizarEmail(v: Vistoria) {
  if (!v.mail.editSub) v.mail.sub = assuntoEmail(v);
  if (!v.mail.editBody) v.mail.body = corpoEmail(v);
}

/* ---------- importação da v1 ---------- */

const V1_NAT = ['Retorno / refluxo de esgoto', 'Vazamento de água (rede, ramal ou cavalete)', 'Obra ou serviço executado pela Sabesp', 'Extravasamento de reservatório ou PV', 'Danos a veículo', 'Outra'];

export interface FotoImportada { meta: FotoMeta; dataUrl: string }
/** Converte o JSON do rascunho da v1 (chave `ovms-vistoria-prelim-v1`). As fotos voltam como data URL para o chamador gravar. */
export function importarV1(json: unknown, agora = new Date()): { v: Vistoria; fotos: FotoImportada[] } {
  const d = json as { f?: Record<string, unknown>; danos?: Dano[]; fotos?: { src: string; w: number; h: number; leg?: string }[]; sig?: Record<string, string>; edited?: Record<string, unknown> };
  if (!d || typeof d !== 'object' || !d.f) throw new Error('Arquivo não parece um rascunho da versão 1.');
  const v = novaVistoria(undefined, agora);
  const src = d.f;
  for (const k of Object.keys(v.f) as (keyof Campos)[]) {
    if (!(k in src)) continue;
    const val = src[k];
    if (typeof v.f[k] === 'boolean') (v.f as unknown as Record<string, unknown>)[k] = !!val;
    else (v.f as unknown as Record<string, unknown>)[k] = String(val ?? '');
  }
  const vist = String(src.vist ?? '').split(' – ');
  v.vist = { nome: vist[0] ?? '', registro: vist.slice(1).join(' – '), unidade: 'Sabesp – OVMS' };
  if (Array.isArray(src.nat)) v.nat = V1_NAT.filter((_, i) => (src.nat as boolean[])[i]);
  if (Array.isArray(src.chk)) (src.chk as string[]).forEach((s, i) => { if (s && CHK[i]) v.chk[CHK[i].t] = s; });
  v.danos = (d.danos ?? []).map(x => ({ ...novoDano(), ...x }));
  v.mail = { to: String(src.eto ?? ''), cc: String(src.ecc ?? ''), sub: String(src.esub ?? ''), body: String(src.ebody ?? ''), editSub: !!d.edited?.esub, editBody: !!d.edited?.ebody };
  const fotos = (d.fotos ?? []).map(x => ({ meta: { id: novoId(), leg: x.leg ?? '', w: x.w, h: x.h }, dataUrl: x.src }));
  v.fotos = fotos.map(x => x.meta);
  const sigV1 = d.sig ?? {};
  if (sigV1.sv) v.sig.sv = { img: sigV1.sv, w: 0, h: 0, em: agora.toISOString() };
  if (sigV1.sd) v.sig.sd = { img: sigV1.sd, w: 0, h: 0, em: agora.toISOString(), hash: resumo(conteudoDeclarante(v)) };
  return { v, fotos };
}
