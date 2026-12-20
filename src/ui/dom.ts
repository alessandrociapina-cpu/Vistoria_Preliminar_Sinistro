/* Utilitários mínimos de DOM, sem framework. */

type Filho = Node | string | number | false | null | undefined | Filho[];
type Attrs = Record<string, unknown> & { class?: string; style?: string };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...filhos: Filho[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'value' && 'value' in el) (el as HTMLInputElement).value = String(v);
    else if (k === 'checked' && 'checked' in el) (el as HTMLInputElement).checked = !!v;
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  anexar(el, filhos);
  return el;
}
function anexar(el: Node, filhos: Filho[]) {
  for (const c of filhos) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) anexar(el, c);
    else el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
}

export const $ = <T extends Element = HTMLElement>(sel: string, raiz: ParentNode = document) => raiz.querySelector<T>(sel);

/** Linha de versão, no mesmo formato dos outros apps da OVMS. */
export const versaoInfo = () => h('p', { class: 'versao-info' }, `Versão ${__VERSAO__} | Última atualização: ${__ATUALIZACAO__}`);

/** Ícones em SVG, traço grosso para ler no sol. */
const I: Record<string, string> = {
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  avancar: '<path d="M9 5l7 7-7 7"/>',
  salvar: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  galeria: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  cima: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  baixo: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  pdf: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
  compartilhar: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  caneta: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M4 16V4h12"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  ok: '<path d="M4 12l5 5L20 6"/>',
  alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  desfazer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  olho: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  envelope: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
};
export function icone(nome: keyof typeof I | string, tam = 24): SVGSVGElement {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[nome] ?? ''}</svg>`;
  return t.content.firstChild as SVGSVGElement;
}

/* ---------- avisos e diálogos ---------- */

let toastT: ReturnType<typeof setTimeout> | undefined;
export function aviso(msg: string, tipo: 'ok' | 'erro' | 'info' = 'info', ms = 3500) {
  let el = $('#toast');
  if (!el) { el = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
  el.className = 'toast ' + tipo;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el!.hidden = true; }, ms);
}

export function confirmar(titulo: string, texto: string, sim = 'Confirmar', perigo = false): Promise<boolean> {
  return new Promise(ok => {
    const fechar = (r: boolean) => { d.close(); d.remove(); ok(r); };
    const d = h('dialog', { class: 'dlg' },
      h('h2', null, titulo),
      h('p', null, texto),
      h('div', { class: 'dlg-acoes' },
        h('button', { type: 'button', class: 'btn', onclick: () => fechar(false) }, 'Cancelar'),
        h('button', { type: 'button', class: perigo ? 'btn perigo' : 'btn pri', onclick: () => fechar(true) }, sim)));
    d.addEventListener('cancel', e => { e.preventDefault(); fechar(false); });
    document.body.append(d);
    d.showModal();
  });
}

/** Ditado por voz (Web Speech API), quando o navegador oferece. */
type Reconhecedor = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
const SR = (globalThis as unknown as { SpeechRecognition?: new () => Reconhecedor; webkitSpeechRecognition?: new () => Reconhecedor });
export const temDitado = () => !!(SR.SpeechRecognition || SR.webkitSpeechRecognition);
export function botaoDitado(alvo: HTMLTextAreaElement): HTMLButtonElement | null {
  const Ctor = SR.SpeechRecognition || SR.webkitSpeechRecognition;
  if (!Ctor) return null;
  let rec: Reconhecedor | null = null;
  const b = h('button', { type: 'button', class: 'btn mini', 'aria-label': 'Ditar por voz' }, icone('mic', 20), 'Ditar');
  b.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new Ctor();
    rec.lang = 'pt-BR'; rec.interimResults = false; rec.continuous = false;
    rec.onresult = e => {
      const t = Array.from(e.results).map(r => r[0].transcript).join(' ').trim();
      if (!t) return;
      alvo.value = (alvo.value.trim() ? alvo.value.replace(/\s*$/, ' ') : '') + t;
      alvo.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rec.onend = rec.onerror = () => { rec = null; b.classList.remove('gravando'); b.lastChild!.textContent = 'Ditar'; };
    b.classList.add('gravando'); b.lastChild!.textContent = 'Ouvindo… toque para parar';
    try { rec.start(); } catch { rec = null; }
  });
  return b;
}
