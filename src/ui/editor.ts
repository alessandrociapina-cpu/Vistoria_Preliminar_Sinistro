/* Editor de uma vistoria: progresso no topo, etapa no meio, barra fixa embaixo (Voltar · Salvar · Próximo). */
import { atualizarEmail, conferirAssinaturaDeclarante, type Vistoria } from '../model';
import { obter, pedirPersistencia, salvar } from '../store';
import { ETAPAS } from './etapas';
import type { Ctx } from './campos';
import { aviso, h, icone } from './dom';

let atual: { v: Vistoria; pendente: boolean; t?: ReturnType<typeof setTimeout> } | null = null;

/** Grava já o que estiver pendente (ao sair da tela ou do app). */
export async function salvarAgora() {
  if (!atual?.pendente) return;
  clearTimeout(atual.t);
  atual.pendente = false;
  await salvar(atual.v);
  marcarSalvo();
}
function marcarSalvo() {
  const el = document.getElementById('salvo');
  if (el) el.textContent = 'Salvo às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvarAgora(); });
window.addEventListener('pagehide', () => { salvarAgora(); });

export async function telaEditor(raiz: HTMLElement, id: string, n: number) {
  if (atual && atual.v.id !== id) await salvarAgora();
  const v = atual?.v.id === id ? atual.v : await obter(id);
  if (!v) { aviso('Vistoria não encontrada.', 'erro'); location.hash = '#/'; return; }
  // inicialização explícita: carregar → hidratar → só então ligar o salvamento automático (C-07)
  atual = { v, pendente: false };
  const est = atual;
  n = Math.min(Math.max(1, n || 1), ETAPAS.length);
  const etapa = ETAPAS[n - 1];

  const ctx: Ctx = {
    v,
    mudou() {
      atualizarEmail(v);
      if (conferirAssinaturaDeclarante(v)) aviso('Os dados mudaram depois da assinatura do declarante: será preciso assinar de novo.', 'erro', 7000);
      est.pendente = true;
      clearTimeout(est.t);
      est.t = setTimeout(() => { est.pendente = false; salvar(v).then(marcarSalvo); pedirPersistencia(); }, 500);
      const s = document.getElementById('salvo'); if (s) s.textContent = 'Alterado…';
    },
    redesenhar() { const y = scrollY; telaEditor(raiz, id, n).then(() => scrollTo(0, y)); },
    ir(k) { location.hash = `#/v/${id}/${k}`; },
  };

  const titulo = v.f.os ? `OS ${v.f.os}` : 'Nova vistoria';
  const listaEtapas = () => {
    const d = h('dialog', { class: 'dlg etapas-dlg' },
      h('h2', null, 'Etapas'),
      h('ol', null, ...ETAPAS.map((e, i) => h('li', null,
        h('button', { type: 'button', class: 'etapa-item' + (i + 1 === n ? ' atual' : ''), onclick: () => { d.close(); d.remove(); ctx.ir(i + 1); } },
          h('span', { class: 'num' }, String(i + 1)), h('span', { class: 'tit' }, e.titulo), e.feita(v) ? icone('ok', 22) : null)))),
      h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); d.remove(); } }, 'Fechar'));
    d.addEventListener('cancel', () => d.remove());
    document.body.append(d); d.showModal();
  };

  const topo = h('header', { class: 'topo' },
    h('div', { class: 'topo-linha' },
      h('a', { href: '#/', class: 'btn mini', 'aria-label': 'Minhas vistorias' }, icone('voltar', 20), 'Vistorias'),
      h('span', { class: 'topo-tit' }, titulo),
      h('span', { id: 'salvo', class: 'salvo' }, '')),
    h('button', { type: 'button', class: 'progresso', onclick: listaEtapas, 'aria-label': `Etapa ${n} de ${ETAPAS.length}: ${etapa.titulo}. Toque para ver todas as etapas.` },
      h('div', { class: 'barra' }, h('div', { style: `width:${(n / ETAPAS.length) * 100}%` })),
      h('div', { class: 'progresso-txt' }, h('span', null, `Etapa ${n} de ${ETAPAS.length}`), h('span', { class: 'ver-etapas' }, 'Etapas', icone('lista', 22)))));

  const corpo = await etapa.render(ctx);
  const rodape = h('nav', { class: 'rodape', 'aria-label': 'Navegação entre etapas' },
    h('button', { type: 'button', class: 'btn', disabled: n === 1, onclick: () => ctx.ir(n - 1) }, icone('voltar'), 'Voltar'),
    h('button', { type: 'button', class: 'btn', onclick: async () => { est.pendente = true; await salvarAgora(); aviso('Vistoria salva neste aparelho.', 'ok'); } }, icone('salvar'), 'Salvar'),
    n < ETAPAS.length
      ? h('button', { type: 'button', class: 'btn pri', onclick: () => ctx.ir(n + 1) }, 'Próximo', icone('avancar'))
      : h('a', { href: '#/', class: 'btn pri' }, 'Concluir', icone('ok')));

  raiz.replaceChildren(topo, h('main', { class: 'conteudo', id: 'conteudo' },
    h('div', { class: 'etapa-cab' },
      h('span', { class: 'etapa-num', 'aria-hidden': 'true' }, String(n)),
      h('div', null, h('h1', { class: 'etapa-tit' }, etapa.titulo), h('p', { class: 'etapa-sub' }, etapa.sub))),
    corpo), rodape);
  document.title = `${etapa.titulo} · ${titulo}`;

}

/** Enter num campo de uma linha vai para o próximo campo da etapa. */
export function ligarEnterProximo() {
  document.addEventListener('keydown', e => {
    const t = e.target as HTMLElement;
    if (e.key !== 'Enter' || t.tagName !== 'INPUT' || ['checkbox', 'file', 'number'].includes((t as HTMLInputElement).type) || !t.closest('main')) return;
    e.preventDefault();
    const todos = [...document.querySelectorAll<HTMLElement>('main input:not([type=checkbox]):not([type=file]), main textarea')].filter(x => x.offsetParent);
    const prox = todos[todos.indexOf(t) + 1];
    if (prox) prox.focus(); else (t as HTMLInputElement).blur();
  });
}
