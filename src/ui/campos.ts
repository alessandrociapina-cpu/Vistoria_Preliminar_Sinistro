/* Campos do formulário ligados ao modelo. Cada alteração chama ctx.mudou(). */
import type { CampoTexto, Vistoria } from '../model';
import { botaoDitado, h, icone } from './dom';

export interface Ctx {
  v: Vistoria;
  /** registra a alteração: atualiza e-mail automático, confere assinatura, agenda o salvamento */
  mudou(): void;
  /** redesenha a etapa atual */
  redesenhar(): void;
  ir(etapa: number): void;
}

let seq = 0;
const novoIdCampo = (k: string) => `c-${k}-${++seq}`;

export interface OpcTexto {
  tipo?: string; inputmode?: string; autocomplete?: string; placeholder?: string;
  dica?: string; mascara?: (s: string) => string; largura?: 'meia' | 'inteira';
}

export function texto(ctx: Ctx, k: CampoTexto, rotulo: string, o: OpcTexto = {}) {
  const id = novoIdCampo(k);
  const inp = h('input', {
    id, name: k, type: o.tipo ?? 'text', value: ctx.v.f[k], inputmode: o.inputmode, autocomplete: o.autocomplete ?? 'off',
    placeholder: o.placeholder, enterkeyhint: 'next', autocapitalize: o.tipo === 'email' ? 'off' : 'sentences', spellcheck: o.tipo === 'email' ? 'false' : null,
    'aria-describedby': o.dica ? id + '-d' : null,
    oninput: (e: Event) => { ctx.v.f[k] = (e.target as HTMLInputElement).value; ctx.mudou(); },
    onblur: (e: Event) => {
      if (!o.mascara) return;
      const el = e.target as HTMLInputElement, m = o.mascara(el.value);
      if (m !== el.value) { el.value = m; ctx.v.f[k] = m; ctx.mudou(); }
    },
  });
  return h('div', { class: 'campo' + (o.largura === 'meia' ? ' meia' : '') },
    h('label', { for: id }, rotulo), inp, o.dica ? h('p', { class: 'dica', id: id + '-d' }, o.dica) : null);
}

export function area(ctx: Ctx, k: CampoTexto, rotulo: string, o: { placeholder?: string; linhas?: number; ditado?: boolean; dica?: string } = {}) {
  const id = novoIdCampo(k);
  const ta = h('textarea', {
    id, name: k, rows: o.linhas ?? 4, placeholder: o.placeholder, autocapitalize: 'sentences', spellcheck: 'true',
    oninput: (e: Event) => { ctx.v.f[k] = (e.target as HTMLTextAreaElement).value; ctx.mudou(); autoAltura(e.target as HTMLTextAreaElement); },
  });
  ta.value = ctx.v.f[k];
  requestAnimationFrame(() => autoAltura(ta));
  const mic = o.ditado ? botaoDitado(ta) : null;
  return h('div', { class: 'campo' },
    h('div', { class: 'rotulo-linha' }, h('label', { for: id }, rotulo), mic),
    ta, o.dica ? h('p', { class: 'dica' }, o.dica) : null);
}
export function autoAltura(ta: HTMLTextAreaElement) {
  ta.style.height = 'auto';
  ta.style.height = Math.min(Math.max(ta.scrollHeight + 4, 110), 520) + 'px';
}

/** Escolha única em botões grandes. Tocar de novo na opção marcada desmarca. */
export function escolha(rotulo: string, opcoes: readonly string[], atual: () => string, definir: (s: string) => void, o: { curtos?: Record<string, string>; colunas?: number } = {}) {
  const grupo = h('div', { class: 'chips' + (o.colunas ? ' col' + o.colunas : ''), role: 'radiogroup', 'aria-label': rotulo });
  const desenhar = () => {
    grupo.replaceChildren(...opcoes.map(op => {
      const sel = atual() === op;
      return h('button', {
        type: 'button', class: 'chip' + (sel ? ' sel' : ''), role: 'radio', 'aria-checked': String(sel),
        onclick: () => { definir(sel ? '' : op); desenhar(); },
      }, sel ? icone('ok', 18) : null, o.curtos?.[op] ?? op);
    }));
  };
  desenhar();
  return h('div', { class: 'campo' }, h('span', { class: 'rotulo' }, rotulo), grupo);
}

export function escolhaCampo(ctx: Ctx, k: CampoTexto, rotulo: string, opcoes: readonly string[], o: { colunas?: number } = {}) {
  return escolha(rotulo, opcoes, () => ctx.v.f[k], s => { ctx.v.f[k] = s; ctx.mudou(); }, o);
}

/** Múltipla escolha em botões grandes. */
export function multipla(rotulo: string, opcoes: readonly string[], atual: () => string[], definir: (s: string[]) => void) {
  const grupo = h('div', { class: 'chips col1', role: 'group', 'aria-label': rotulo });
  const desenhar = () => {
    grupo.replaceChildren(...opcoes.map(op => {
      const sel = atual().includes(op);
      return h('button', {
        type: 'button', class: 'chip check' + (sel ? ' sel' : ''), role: 'checkbox', 'aria-checked': String(sel),
        onclick: () => { definir(sel ? atual().filter(x => x !== op) : [...atual(), op]); desenhar(); },
      }, h('span', { class: 'caixa', 'aria-hidden': 'true' }, sel ? icone('ok', 18) : null), op);
    }));
  };
  desenhar();
  return h('div', { class: 'campo' }, h('span', { class: 'rotulo' }, rotulo), grupo);
}

export function interruptor(rotulo: string, atual: () => boolean, definir: (b: boolean) => void) {
  const id = novoIdCampo('sw');
  const inp = h('input', { id, type: 'checkbox', class: 'sw', checked: atual(), onchange: (e: Event) => definir((e.target as HTMLInputElement).checked) });
  return h('label', { class: 'linha-sw', for: id }, inp, h('span', null, rotulo));
}

/** Bloco com título que agrupa campos relacionados dentro de uma etapa. */
export function grupo(titulo: string, ...filhos: (Node | null | false)[]) {
  return h('section', { class: 'grupo' }, h('h2', { class: 'grupo-tit' }, titulo), h('div', { class: 'grupo-corpo' }, ...filhos));
}
