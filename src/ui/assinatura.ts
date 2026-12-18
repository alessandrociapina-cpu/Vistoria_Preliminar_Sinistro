/* Assinatura em tela cheia: traço com espessura pela velocidade, Desfazer, Limpar e Confirmar.
   Funciona em pé ou deitado; ao girar o aparelho o traço é preservado e reescalado. */
import SignaturePad, { type PointGroup } from 'signature_pad';
import type { Assinatura } from '../model';
import { h, icone } from './dom';

export interface OpcoesAssinatura { titulo: string; subtitulo?: string }

export function abrirAssinatura(o: OpcoesAssinatura): Promise<Assinatura | null> {
  return new Promise(resolve => {
    const canvas = h('canvas', { class: 'sig-canvas', 'aria-label': 'Área de assinatura. Assine com o dedo.' });
    const dica = h('p', { class: 'sig-dica' }, 'Gire o celular para ter mais espaço');
    const btUndo = h('button', { type: 'button', class: 'btn', disabled: true }, icone('desfazer'), 'Desfazer');
    const btLimpar = h('button', { type: 'button', class: 'btn', disabled: true }, icone('lixo'), 'Limpar');
    const btOk = h('button', { type: 'button', class: 'btn pri', disabled: true }, icone('ok'), 'Confirmar');
    const btSair = h('button', { type: 'button', class: 'btn', 'aria-label': 'Cancelar assinatura' }, icone('fechar'), 'Cancelar');
    const area = h('div', { class: 'sig-area' }, canvas, h('div', { class: 'sig-linha', 'aria-hidden': 'true' }, h('span', null, '✕')), dica);
    const tela = h('div', { class: 'sig-tela', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.titulo },
      h('header', { class: 'sig-topo' }, h('strong', null, o.titulo), o.subtitulo ? h('span', null, o.subtitulo) : null),
      area,
      h('footer', { class: 'sig-acoes' }, btSair, btUndo, btLimpar, btOk));
    document.body.append(tela);
    document.documentElement.classList.add('travado');

    const pad = new SignaturePad(canvas, { minWidth: 1.2, maxWidth: 4, penColor: '#000', backgroundColor: 'rgba(0,0,0,0)', velocityFilterWeight: 0.6, throttle: 8 });
    let cssW = 0, cssH = 0;
    const estado = () => {
      const vazio = pad.isEmpty();
      btUndo.disabled = btLimpar.disabled = btOk.disabled = vazio;
      dica.hidden = !vazio || innerWidth > innerHeight;
    };
    const ajustar = () => {
      const r = area.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dados = pad.toData();
      const k = cssW ? Math.min(r.width / cssW, r.height / cssH) : 1;
      const dpr = Math.max(window.devicePixelRatio || 1, 1);
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      canvas.style.width = r.width + 'px'; canvas.style.height = r.height + 'px';
      canvas.getContext('2d')!.scale(dpr, dpr);
      cssW = r.width; cssH = r.height;
      pad.clear();
      if (dados.length) pad.fromData(k === 1 ? dados : dados.map(g => ({ ...g, points: g.points.map(p => ({ ...p, x: p.x * k, y: p.y * k })) })));
      estado();
    };
    const ro = new ResizeObserver(() => requestAnimationFrame(ajustar));
    ro.observe(area);
    pad.addEventListener('endStroke', estado);

    btUndo.onclick = () => { const d = pad.toData(); d.pop(); pad.fromData(d); estado(); };
    btLimpar.onclick = () => { pad.clear(); estado(); };

    // tela cheia e paisagem quando o aparelho permite (Android); no iPhone fica a dica de girar
    const el = document.documentElement;
    const telaCheia = !document.fullscreenElement && el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }).then(() => true, () => false) : Promise.resolve(false);
    telaCheia.then(ok => { if (ok) (screen.orientation as unknown as { lock?(o: string): Promise<void> })?.lock?.('landscape').catch(() => {}); });

    const fechar = async (r: Assinatura | null) => {
      ro.disconnect(); pad.off();
      try { (screen.orientation as unknown as { unlock?(): void })?.unlock?.(); } catch { /* */ }
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      document.documentElement.classList.remove('travado');
      tela.remove();
      resolve(r);
    };
    btSair.onclick = () => fechar(null);
    btOk.onclick = () => fechar(recortar(pad.toData(), canvas));
    estado();
  });
}

/** Recorta ao contorno do traço, fundo branco, PNG. */
function recortar(dados: PointGroup[], canvas: HTMLCanvasElement): Assinatura | null {
  const pts = dados.flatMap(g => g.points);
  if (!pts.length) return null;
  const pad = 8;
  const dpr = canvas.width / parseFloat(canvas.style.width || String(canvas.width));
  let x0 = Math.min(...pts.map(p => p.x)) - pad, y0 = Math.min(...pts.map(p => p.y)) - pad;
  let x1 = Math.max(...pts.map(p => p.x)) + pad, y1 = Math.max(...pts.map(p => p.y)) + pad;
  x0 = Math.max(0, x0); y0 = Math.max(0, y0);
  x1 = Math.min(canvas.width / dpr, x1); y1 = Math.min(canvas.height / dpr, y1);
  const sw = (x1 - x0) * dpr, sh = (y1 - y0) * dpr;
  const k = Math.min(1, 900 / sw);
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(sw * k)); out.height = Math.max(1, Math.round(sh * k));
  const c = out.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height);
  c.drawImage(canvas, x0 * dpr, y0 * dpr, sw, sh, 0, 0, out.width, out.height);
  return { img: out.toDataURL('image/png'), w: out.width, h: out.height, em: new Date().toISOString() };
}
