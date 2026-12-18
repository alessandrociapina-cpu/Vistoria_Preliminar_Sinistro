/* Monta o PDF no navegador: carrega fontes, logo e fotos do aparelho e chama gerarRelatorio. */
import regularUrl from './fonts/DejaVuSansCondensed.ttf?url';
import boldUrl from './fonts/DejaVuSansCondensed-Bold.ttf?url';
import italicUrl from './fonts/DejaVuSansCondensed-Oblique.ttf?url';
import { gerarRelatorio, type Fontes, type Imagem } from './relatorio';
import { obterFoto, lerConfig, type ArquivoGuardado } from '../store';
import type { Vistoria } from '../model';

/* Arquivos opcionais fora do git: logo e Tahoma colocados em assets/ entram no build se existirem. */
const LOGO_BUILD = Object.values(import.meta.glob('../../assets/logo*.{jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }))[0] as string | undefined;
const TAHOMA_BUILD = import.meta.glob('../../assets/fonts/tahoma*.ttf', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export function base64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
const buscar = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error('Não foi possível carregar ' + url); return r.arrayBuffer(); };

let cacheFontes: Promise<Fontes> | undefined;
export const esquecerFontes = () => { cacheFontes = undefined; };

/** Tahoma do aparelho (Ajustes) ou do build, se houver; senão DejaVu Sans Condensed. */
export function carregarFontes(): Promise<Fontes> {
  return (cacheFontes ??= (async () => {
    const t = await lerConfig<{ regular?: ArquivoGuardado; bold?: ArquivoGuardado }>('fonteTahoma');
    if (t?.regular) return { nome: 'Tahoma', regular: base64(t.regular.dados), bold: base64((t.bold ?? t.regular).dados) };
    const tr = Object.entries(TAHOMA_BUILD).find(([k]) => /tahoma\.ttf$/i.test(k))?.[1];
    const tb = Object.entries(TAHOMA_BUILD).find(([k]) => /tahomabd\.ttf$/i.test(k))?.[1];
    if (tr) { const r = base64(await buscar(tr)); return { nome: 'Tahoma', regular: r, bold: tb ? base64(await buscar(tb)) : r }; }
    const [r, b, i] = await Promise.all([regularUrl, boldUrl, italicUrl].map(buscar));
    return { nome: 'DejaVu', regular: base64(r), bold: base64(b), italic: base64(i) };
  })().catch(e => { cacheFontes = undefined; throw e; }));
}

async function dimensoes(blob: Blob): Promise<{ w: number; h: number }> {
  const b = await createImageBitmap(blob);
  const r = { w: b.width, h: b.height };
  b.close();
  return r;
}

export async function carregarLogo(): Promise<Imagem | null> {
  const l = await lerConfig<ArquivoGuardado>('logo');
  let buf: ArrayBuffer | undefined, tipo = '';
  if (l) { buf = l.dados; tipo = l.tipo; }
  else if (LOGO_BUILD) { buf = await buscar(LOGO_BUILD); tipo = /\.png$/i.test(LOGO_BUILD) ? 'image/png' : 'image/jpeg'; }
  if (!buf) return null;
  const { w, h } = await dimensoes(new Blob([buf], { type: tipo }));
  return { data: new Uint8Array(buf), fmt: tipo.includes('png') ? 'PNG' : 'JPEG', w, h };
}

export async function montarPdf(v: Vistoria, interno: boolean): Promise<Blob> {
  const [fontes, logo, fotos] = await Promise.all([
    carregarFontes(),
    carregarLogo(),
    Promise.all(v.fotos.map(async f => {
      const b = await obterFoto(f.id);
      return b ? { data: new Uint8Array(await b.arrayBuffer()), fmt: 'JPEG' as const, w: f.w, h: f.h } : null;
    })),
  ]);
  return gerarRelatorio(v, { interno, fontes, logo, fotos }).output('blob');
}
