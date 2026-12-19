/* As etapas do formulário (1 a 10). */
import {
  CHK, CHK_OPC, NAT, NEXO, ORIENTACOES_PADRAO, PORTE, SIT_DANO, SOLEIRA, TIPOLOGIA, TIPO_DANO, USO, VINCULO,
  assinaturaDeclaranteValida, br, conteudoDeclarante, dataHora, emailValido, endereco, mascaraDoc, mascaraTel,
  naturezas, nomeArquivo, novoDano, novoId, resumo, validar, RESSALVA, type Vistoria,
} from '../model';
import { excluirFoto, lerAjustes, lerPerfil, obterFoto, salvar, salvarFoto } from '../store';
import { posicaoAtual, processarFoto } from '../fotos';
import { montarPdf } from '../pdf/navegador';
import { abrir, baixar, compartilhar, LIMITE_ALERTA, podeCompartilharArquivo, preabrir } from '../envio';
import { abrirAssinatura } from './assinatura';
import { area, autoAltura, escolha, escolhaCampo, grupo, interruptor, multipla, texto, type Ctx } from './campos';
import { aviso, botaoDitado, confirmar, h, icone } from './dom';

export interface Etapa { titulo: string; curto: string; sub: string; feita(v: Vistoria): boolean; render(ctx: Ctx): HTMLElement | Promise<HTMLElement> }

const secao = (...filhos: (Node | null | false)[]) => h('div', { class: 'etapa' }, ...filhos);
const grade = (...filhos: Node[]) => h('div', { class: 'grade' }, ...filhos);

export const ETAPAS: Etapa[] = [
  {
    titulo: 'Identificação', curto: 'Identificação', sub: 'OS, datas e quem da Sabesp participou da vistoria.', feita: v => !!(v.f.os && v.f.dtv),
    render: ctx => secao(
      grupo('Ordem de serviço',
        texto(ctx, 'os', 'OS da vistoria', { inputmode: 'numeric', placeholder: 'ex.: 2637881286' }),
        texto(ctx, 'prot', 'Protocolo do sinistro', { placeholder: 'se houver' })),
      grupo('Datas',
        grade(
          texto(ctx, 'dtv', 'Data da vistoria', { tipo: 'date', largura: 'meia' }),
          texto(ctx, 'hrv', 'Hora', { tipo: 'time', largura: 'meia' })),
        texto(ctx, 'dto', 'Data da ocorrência informada', { tipo: 'date' })),
      grupo('Equipe da Sabesp',
        vistoriadorResumo(ctx),
        texto(ctx, 'acomp', 'Equipe Sabesp presente', { placeholder: 'nome e função, se houver', dica: 'Outros funcionários ou contratados da Sabesp que estavam no local.', autocomplete: 'off' }))),
  },
  {
    titulo: 'Declarante', curto: 'Declarante', sub: 'Quem atendeu a vistoria pelo imóvel e vai receber o relatório.', feita: v => !!v.f.dnome,
    render: ctx => secao(
      grupo('Identificação',
        texto(ctx, 'dnome', 'Nome completo', { autocomplete: 'off' }),
        texto(ctx, 'ddoc', 'RG ou CPF', { inputmode: 'numeric', dica: 'Só números vira CPF com pontos automaticamente. RG com letra: digite como está no documento.', mascara: mascaraDoc })),
      grupo('Contato',
        texto(ctx, 'dtel', 'Telefone', { tipo: 'tel', inputmode: 'tel', placeholder: '(12) 99999-0000', mascara: mascaraTel }),
        texto(ctx, 'demail', 'E-mail (para enviar o relatório)', { tipo: 'email', inputmode: 'email' })),
      grupo('Relação com o imóvel',
        escolhaCampo(ctx, 'dvinc', 'Vínculo', VINCULO, { colunas: 2 }),
        texto(ctx, 'dtit', 'Código do cliente / titular da ligação', { inputmode: 'numeric' }))),
  },
  {
    titulo: 'Imóvel', curto: 'Imóvel', sub: 'Endereço e características do imóvel atingido.', feita: v => !!(v.f.end && v.f.num),
    render: ctx => secao(
      grupo('Endereço',
        texto(ctx, 'end', 'Logradouro', { placeholder: 'Rua, avenida…', autocomplete: 'off' }),
        grade(
          texto(ctx, 'num', 'Número', { inputmode: 'numeric', largura: 'meia' }),
          texto(ctx, 'comp', 'Complemento', { largura: 'meia' })),
        texto(ctx, 'bairro', 'Bairro'),
        texto(ctx, 'mun', 'Município')),
      grupo('Características',
        escolhaCampo(ctx, 'uso', 'Uso', USO, { colunas: 2 }),
        escolhaCampo(ctx, 'tip', 'Tipologia', TIPOLOGIA, { colunas: 2 }),
        escolhaCampo(ctx, 'sol', 'Soleira em relação à via', SOLEIRA, { colunas: 1 }))),
  },
  {
    titulo: 'Ocorrência informada', curto: 'Ocorrência', sub: 'O que o declarante relata, com as palavras dele.', feita: v => !!(v.nat.length || v.f.relato),
    render: ctx => {
      const outra = texto(ctx, 'nout', 'Outra natureza', { placeholder: 'descreva' });
      const mostrarOutra = () => { outra.hidden = !ctx.v.nat.includes('Outra'); };
      mostrarOutra();
      return secao(
        grupo('Natureza',
          multipla('Pode marcar mais de uma', NAT, () => ctx.v.nat, s => { ctx.v.nat = s; mostrarOutra(); ctx.mudou(); }),
          outra),
        grupo('Relato',
          area(ctx, 'relato', 'Relato do declarante', { ditado: true, linhas: 6, placeholder: 'Quando começou, o que aconteceu, o que foi atingido…' }),
          texto(ctx, 'oss', 'OS relacionadas', { inputmode: 'numeric', placeholder: 'atendimento, reparo etc.' })));
    },
  },
  {
    titulo: 'Constatações no local', curto: 'Constatações', sub: 'O que você verificou no local.', feita: v => !!(Object.values(v.chk).some(Boolean) || v.f.desc),
    render: ctx => {
      const curtos: Record<string, string> = { 'Não se aplica': 'N/A', 'Não verificado': 'Não verif.' };
      const lista = h('div', { class: 'checklist' });
      const desenhar = () => lista.replaceChildren(...CHK.map(c => escolha(c.t, CHK_OPC, () => ctx.v.chk[c.t] ?? '', s => { ctx.v.chk[c.t] = s; ctx.mudou(); }, { curtos, colunas: 4 })));
      desenhar();
      const ehEsgoto = () => ctx.v.nat.some(n => /esgoto|PV/.test(n));
      const marcar = (filtro: (c: typeof CHK[number]) => boolean) => {
        CHK.filter(filtro).forEach(c => { if (!ctx.v.chk[c.t]) ctx.v.chk[c.t] = 'Não se aplica'; });
        ctx.mudou(); desenhar();
      };
      return secao(
        grupo('Lista de verificação',
          h('div', { class: 'acoes-linha' },
            !ehEsgoto() ? h('button', { type: 'button', class: 'btn mini', onclick: () => marcar(c => !!c.esgoto) }, 'Itens de esgoto: N/A') : null,
            h('button', { type: 'button', class: 'btn mini', onclick: () => marcar(() => true) }, 'Vazios: N/A')),
          lista),
        grupo('Descrição técnica',
          area(ctx, 'desc', 'Descrição técnica da vistoria', { ditado: true, linhas: 7, placeholder: 'O que foi verificado no local, origem provável, condições da rede, do ramal e das instalações internas…' })));
    },
  },
  {
    titulo: 'Danos alegados e verificados', curto: 'Danos', sub: 'Cada dano alegado e o que foi constatado.', feita: v => !!(v.danos.length || v.f.pre),
    render: ctx => {
      const caixa = h('div', { class: 'danos' });
      const desenhar = () => caixa.replaceChildren(...ctx.v.danos.map((d, i) => {
        const inp = (k: 'loc' | 'qtd', rot: string, ph: string) => {
          const id = `d${i}${k}`;
          return h('div', { class: 'campo' }, h('label', { for: id }, rot), h('input', { id, value: d[k], placeholder: ph, enterkeyhint: 'next', oninput: (e: Event) => { d[k] = (e.target as HTMLInputElement).value; ctx.mudou(); } }));
        };
        const des = h('textarea', { id: `d${i}des`, rows: 3, oninput: (e: Event) => { d.des = (e.target as HTMLTextAreaElement).value; ctx.mudou(); autoAltura(e.target as HTMLTextAreaElement); } });
        des.value = d.des;
        return h('div', { class: 'cartao' },
          h('div', { class: 'cartao-topo' }, h('strong', null, `Dano ${i + 1}`),
            h('button', { type: 'button', class: 'btn mini perigo', onclick: async () => { if (await confirmar(`Remover o dano ${i + 1}?`, d.des || d.loc || 'Dano sem descrição.', 'Remover', true)) { ctx.v.danos.splice(i, 1); ctx.mudou(); desenhar(); } } }, icone('lixo', 18), 'Remover')),
          escolha('Tipo', TIPO_DANO, () => d.cat, s => { d.cat = s || TIPO_DANO[0]; ctx.mudou(); }, { colunas: 2 }),
          inp('loc', 'Local / ambiente', 'cozinha, muro frontal…'),
          h('div', { class: 'campo' }, h('div', { class: 'rotulo-linha' }, h('label', { for: `d${i}des` }, 'Descrição'), botaoDitado(des)), des),
          inp('qtd', 'Quantidade / medida', 'ex.: 14 m²'),
          escolha('Situação na vistoria', SIT_DANO, () => d.sit, s => { d.sit = s || SIT_DANO[0]; ctx.mudou(); }, { colunas: 2 }));
      }));
      desenhar();
      return secao(caixa,
        h('button', { type: 'button', class: 'btn grande', onclick: () => { ctx.v.danos.push(novoDano()); ctx.mudou(); desenhar(); caixa.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, icone('mais'), 'Adicionar dano'),
        grupo('Condições preexistentes',
          area(ctx, 'pre', 'Condições preexistentes observadas', { ditado: true, dica: 'Saem no PDF como "não decorrentes do evento informado".', placeholder: 'Trincas antigas, umidade de outra origem, desgaste natural…' })));
    },
  },
  {
    titulo: 'Registro fotográfico', curto: 'Fotos', sub: 'Tire na hora ou escolha da galeria. Escreva uma legenda em cada foto.', feita: v => v.fotos.length > 0, render: etapaFotos,
  },
  {
    titulo: 'Observações e orientações', curto: 'Observações', sub: 'Observações, orientações ao declarante e avaliação interna.', feita: v => !!(v.f.obs || v.f.inexo || v.f.iobs),
    render: ctx => {
      const orient = area(ctx, 'orTxt', 'Orientações ao declarante', { linhas: 8 });
      orient.hidden = !ctx.v.f.orInc;
      return secao(
        grupo('Observações',
          area(ctx, 'obs', 'Observações gerais', { ditado: true })),
        grupo('Orientações ao declarante',
          interruptor('Incluir no relatório', () => ctx.v.f.orInc, b => { ctx.v.f.orInc = b; orient.hidden = !b; ctx.mudou(); }),
          orient,
          h('button', { type: 'button', class: 'btn mini', onclick: async () => { if (await confirmar('Restaurar o texto padrão?', 'O texto das orientações volta ao padrão.', 'Restaurar')) { ctx.v.f.orTxt = ORIENTACOES_PADRAO; ctx.mudou(); ctx.redesenhar(); } } }, 'Restaurar texto padrão')),
        h('div', { class: 'interno' },
          h('span', { class: 'selo' }, 'Uso interno'),
          h('h3', null, 'Avaliação preliminar'),
          h('p', { class: 'nota' }, 'Sai só no PDF interno, nunca no do cliente.'),
          escolhaCampo(ctx, 'inexo', 'Indícios de nexo causal', NEXO, { colunas: 1 }),
          escolhaCampo(ctx, 'iporte', 'Porte estimado', PORTE, { colunas: 3 }),
          area(ctx, 'iobs', 'Notas internas', { ditado: true, placeholder: 'pendências, OS a levantar, dúvidas para o questionário de apuração…' })));
    },
  },
  {
    titulo: 'Assinaturas', curto: 'Assinaturas', sub: 'Vistoriador e declarante assinam na tela, com o dedo.', feita: v => !!v.sig.sv && (assinaturaDeclaranteValida(v) || v.f.nass), render: etapaAssinaturas,
  },
  {
    titulo: 'Revisão e envio', curto: 'Envio', sub: 'Confira as pendências, gere o PDF e envie.', feita: v => v.status !== 'rascunho', render: etapaRevisao,
  },
];

/* ---------- vistoriador (vem do perfil) ---------- */

function vistoriadorResumo(ctx: Ctx) {
  const v = ctx.v;
  const linha = [v.vist.nome, v.vist.registro].filter(Boolean).join(' – ');
  return h('div', { class: 'campo' },
    h('span', { class: 'rotulo' }, 'Vistoriador'),
    h('div', { class: 'quadro' },
      h('span', null, linha || 'Não definido'),
      h('button', {
        type: 'button', class: 'btn mini', onclick: async () => {
          const p = await lerPerfil();
          if (!p?.nome) { location.hash = '#/perfil'; return; }
          v.vist = { nome: p.nome, registro: p.registro, unidade: p.unidade };
          ctx.mudou(); ctx.redesenhar(); aviso('Vistoriador atualizado pelo perfil.', 'ok');
        },
      }, 'Usar meu perfil')));
}

/* ---------- fotos ---------- */

async function etapaFotos(ctx: Ctx): Promise<HTMLElement> {
  const v = ctx.v;
  const urls: string[] = [];
  const grade = h('div', { class: 'fotos' });
  const status = h('p', { class: 'nota', role: 'status' });
  const desenhar = () => {
    urls.splice(0).forEach(URL.revokeObjectURL);
    status.textContent = v.fotos.length ? `${v.fotos.length} foto(s) no relatório.` : 'Nenhuma foto ainda.';
    grade.replaceChildren(...v.fotos.map((f, i) => {
      const img = h('img', { alt: `Foto ${i + 1}`, loading: 'lazy' });
      obterFoto(f.id).then(b => { if (b) { const u = URL.createObjectURL(b); urls.push(u); img.src = u; } });
      const leg = h('textarea', { rows: 2, placeholder: `Legenda da foto ${i + 1}`, 'aria-label': `Legenda da foto ${i + 1}`, oninput: (e: Event) => { f.leg = (e.target as HTMLTextAreaElement).value; ctx.mudou(); } });
      leg.value = f.leg;
      const meta = [dataHora(f.em), f.lat != null ? 'com localização' : ''].filter(Boolean).join(' · ');
      return h('div', { class: 'foto' },
        h('div', { class: 'foto-img' }, img, h('span', { class: 'foto-n' }, String(i + 1))),
        h('div', { class: 'foto-info' },
          leg,
          meta ? h('p', { class: 'nota' }, meta) : null,
          h('div', { class: 'acoes-linha' },
            h('button', { type: 'button', class: 'btn mini', 'aria-label': 'Mover para cima', disabled: i === 0, onclick: () => mover(i, -1) }, icone('cima', 20)),
            h('button', { type: 'button', class: 'btn mini', 'aria-label': 'Mover para baixo', disabled: i === v.fotos.length - 1, onclick: () => mover(i, 1) }, icone('baixo', 20)),
            h('button', {
              type: 'button', class: 'btn mini perigo', onclick: async () => {
                if (!(await confirmar(`Remover a foto ${i + 1}?`, 'A foto será apagada deste aparelho.', 'Remover', true))) return;
                const [r] = v.fotos.splice(i, 1); await excluirFoto(r.id); ctx.mudou(); desenhar();
              },
            }, icone('lixo', 18), 'Remover'))));
    }));
  };
  const mover = (i: number, d: number) => { const j = i + d; [v.fotos[i], v.fotos[j]] = [v.fotos[j], v.fotos[i]]; ctx.mudou(); desenhar(); };

  const incluir = async (files: File[], daCamera: boolean) => {
    if (!files.length) return;
    const aj = await lerAjustes();
    status.textContent = `Processando ${files.length} foto(s)…`;
    const pos = aj.localizacao && daCamera ? await posicaoAtual() : null;
    let ok = 0;
    for (const file of files) {
      try {
        const p = await processarFoto(file, pos);
        const id = novoId();
        await salvarFoto(id, v.id, p.blob);
        v.fotos.push({ id, leg: '', w: p.w, h: p.h, em: p.em, ...(p.lat != null ? { lat: p.lat, lng: p.lng } : {}) });
        ok++;
      } catch { aviso('Não foi possível ler uma das fotos.', 'erro'); }
    }
    await salvar(v);
    ctx.mudou(); desenhar();
    if (ok) aviso(`${ok} foto(s) incluída(s).`, 'ok');
  };
  const entrada = (camera: boolean) => {
    const i = h('input', { type: 'file', accept: 'image/*', hidden: true, ...(camera ? { capture: 'environment' } : { multiple: true }) });
    i.addEventListener('change', () => { const fs = [...(i.files ?? [])]; i.value = ''; incluir(fs, camera); });
    return i;
  };
  const cam = entrada(true), gal = entrada(false);
  desenhar();
  return secao(
    h('div', { class: 'grade' },
      h('button', { type: 'button', class: 'btn pri grande', onclick: () => cam.click() }, icone('camera', 28), 'Câmera'),
      h('button', { type: 'button', class: 'btn grande', onclick: () => gal.click() }, icone('galeria', 28), 'Galeria')),
    cam, gal, status, grade);
}

/* ---------- assinaturas ---------- */

function quadroAssinatura(img?: string, legenda?: string) {
  return img ? h('figure', { class: 'sig-quadro' }, h('img', { src: img, alt: 'Assinatura' }), legenda ? h('figcaption', null, legenda) : null) : h('div', { class: 'sig-quadro vazio' }, 'Sem assinatura');
}

async function etapaAssinaturas(ctx: Ctx): Promise<HTMLElement> {
  const v = ctx.v, perfil = await lerPerfil();
  const assinarVistoriador = async () => {
    const s = await abrirAssinatura({ titulo: 'Assinatura do vistoriador', subtitulo: v.vist.nome || undefined });
    if (s) { v.sig.sv = s; ctx.mudou(); ctx.redesenhar(); }
  };
  const sv = v.sig.sv;
  const blocoV = h('div', { class: 'cartao' },
    h('h3', null, 'Vistoriador'),
    h('p', null, [v.vist.nome, v.vist.registro].filter(Boolean).join(' – ') || 'Defina o vistoriador na etapa 1.'),
    quadroAssinatura(sv?.img, sv ? 'Assinado em ' + dataHora(sv.em) : undefined),
    h('div', { class: 'grade' },
      h('button', { type: 'button', class: 'btn pri grande', onclick: assinarVistoriador }, icone('caneta'), sv ? 'Assinar de novo' : 'Assinar'),
      perfil?.assinatura ? h('button', {
        type: 'button', class: 'btn grande', onclick: () => { v.sig.sv = { ...perfil.assinatura!, em: new Date().toISOString() }; ctx.mudou(); ctx.redesenhar(); },
      }, 'Usar assinatura salva') : null));

  const sd = v.sig.sd, invalida = !!(sd && v.sdInvalida);
  const blocoD = h('div', { class: 'cartao' + (invalida ? ' alerta' : '') },
    h('h3', null, 'Declarante'),
    h('p', null, v.f.dnome || 'Informe o nome na etapa 2.'),
    invalida ? h('p', { class: 'msg-alerta' }, icone('alerta', 20), 'Os dados mudaram depois desta assinatura. Mostre o resumo de novo e colha outra assinatura.') : null,
    v.f.nass ? null : quadroAssinatura(sd && !invalida ? sd.img : undefined, sd && !invalida ? 'Assinado em ' + dataHora(sd.em) : undefined),
    v.f.nass ? null : h('button', { type: 'button', class: 'btn pri grande', onclick: () => leituraDeclarante(ctx) }, icone('olho'), sd ? 'Mostrar resumo e assinar de novo' : 'Mostrar resumo e assinar'),
    h('p', { class: 'nota' }, 'O declarante lê o resumo do que foi registrado antes de assinar.'));

  const motivo = h('div', { class: 'campo' },
    escolha('Motivo', ['Ausente no momento', 'Recusou-se a assinar'], () => v.f.nmot, s => { v.f.nmot = s; ctx.mudou(); redesenharMotivo(); }, { colunas: 1 }),
  );
  const motivoTexto = h('input', { 'aria-label': 'Outro motivo', placeholder: 'ou descreva o motivo', value: v.f.nmot, oninput: (e: Event) => { v.f.nmot = (e.target as HTMLInputElement).value; ctx.mudou(); } });
  const redesenharMotivo = () => { motivoTexto.value = v.f.nmot; };
  const blocoN = h('div', { class: 'campo' },
    interruptor('Declarante não assinou', () => v.f.nass, b => { v.f.nass = b; ctx.mudou(); ctx.redesenhar(); }),
    v.f.nass ? h('div', null, motivo, motivoTexto) : null);
  return secao(blocoV, blocoD, blocoN);
}

/** Tela de leitura para o declarante, depois a assinatura em tela cheia. */
function leituraDeclarante(ctx: Ctx) {
  const v = ctx.v, f = v.f;
  const linha = (r: string, t: string) => (t ? h('div', { class: 'lr' }, h('dt', null, r), h('dd', null, t)) : null);
  const fechar = () => { tela.remove(); document.documentElement.classList.remove('travado'); };
  const tela = h('div', { class: 'leitura', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Resumo para o declarante' },
    h('header', null, h('h2', null, 'Confira antes de assinar'), h('p', null, 'Relatório de Vistoria Preliminar de Sinistro')),
    h('div', { class: 'leitura-corpo' },
      h('dl', null,
        linha('OS', f.os), linha('Vistoria', [br(f.dtv), f.hrv].filter(Boolean).join(' às ')),
        linha('Declarante', [f.dnome, f.ddoc].filter(Boolean).join(' – ')), linha('Imóvel', endereco(f)),
        linha('Natureza', naturezas(v).join('; '))),
      f.relato.trim() ? h('section', null, h('h3', null, 'Relato do declarante'), h('p', null, f.relato)) : null,
      f.desc.trim() ? h('section', null, h('h3', null, 'Constatações da vistoria'), h('p', null, f.desc)) : null,
      v.danos.length ? h('section', null, h('h3', null, 'Danos'), h('ol', null, ...v.danos.map(d => h('li', null, [d.loc, d.des, d.qtd].filter(Boolean).join(' – ') + ` (${d.sit})`)))) : null,
      f.pre.trim() ? h('section', null, h('h3', null, 'Condições preexistentes (não decorrentes do evento)'), h('p', null, f.pre)) : null,
      f.obs.trim() ? h('section', null, h('h3', null, 'Observações'), h('p', null, f.obs)) : null,
      v.fotos.length ? h('p', null, `${v.fotos.length} foto(s) no registro fotográfico.`) : null,
      h('p', { class: 'ressalva' }, RESSALVA)),
    h('footer', null,
      h('button', { type: 'button', class: 'btn grande', onclick: fechar }, icone('voltar'), 'Voltar'),
      h('button', {
        type: 'button', class: 'btn pri grande', onclick: () => {
          // abre a assinatura ainda dentro do toque, para o navegador permitir a tela cheia
          const p = abrirAssinatura({ titulo: 'Assinatura do declarante', subtitulo: f.dnome || undefined });
          fechar();
          p.then(s => {
            if (!s) return;
            v.sig.sd = { ...s, hash: resumo(conteudoDeclarante(v)) };
            v.sdInvalida = false;
            ctx.mudou(); ctx.redesenhar();
            aviso('Assinatura do declarante registrada.', 'ok');
          });
        },
      }, icone('caneta'), 'Li e quero assinar')));
  document.body.append(tela);
  document.documentElement.classList.add('travado');
}

/* ---------- revisão e envio ---------- */

async function etapaRevisao(ctx: Ctx): Promise<HTMLElement> {
  const v = ctx.v;
  const pend = validar(v);
  const lista = (itens: string[], cls: string, tit: string) => itens.length ? h('div', { class: 'pend ' + cls }, h('h3', null, icone(cls === 'bloq' ? 'fechar' : 'alerta', 20), tit), h('ul', null, ...itens.map(t => h('li', null, t)))) : null;

  const situacao = v.status === 'enviada' ? `Enviada em ${dataHora(v.enviadaEm)}` : v.status === 'pdf' ? `PDF gerado em ${dataHora(v.pdfEm)}` : 'Rascunho';
  const temShare = podeCompartilharArquivo();

  const gerar = async (interno: boolean) => {
    if (pend.bloqueios.length) { aviso('Resolva as pendências em vermelho antes de gerar o PDF.', 'erro'); return null; }
    aviso('Gerando PDF…', 'info', 10000);
    try {
      const blob = await montarPdf(v, interno);
      if (blob.size > LIMITE_ALERTA && !(await confirmar('PDF grande', `O PDF tem ${(blob.size / 1048576).toFixed(1)} MB. O Gmail aceita até 25 MB, mas alguns e-mails recusam arquivos acima de 15 MB. Continuar?`, 'Continuar'))) return null;
      if (!interno && v.status === 'rascunho') { v.status = 'pdf'; v.pdfEm = new Date().toISOString(); ctx.mudou(); }
      aviso(`PDF pronto (${(blob.size / 1048576).toFixed(1)} MB).`, 'ok');
      return blob;
    } catch (e) {
      aviso('Erro ao montar o PDF: ' + (e as Error).message, 'erro', 8000);
      return null;
    }
  };
  const destino = () => ({ ...v.mail, to: v.mail.to || v.f.demail });
  const enviar = async (interno: boolean) => {
    const blob = await gerar(interno);
    if (!blob) return;
    const nome = nomeArquivo(v, interno);
    try {
      const r = await compartilhar(blob, nome, interno ? { to: '', cc: '', sub: v.mail.sub + ' (via interna)', body: '' } : destino(),
        () => confirmar('PDF pronto', 'Toque em Compartilhar para escolher o app (Gmail, Outlook, WhatsApp…).', 'Compartilhar'));
      if (r === 'cancelado') { aviso('Compartilhamento cancelado.'); return; }
      if (!interno) { v.status = 'enviada'; v.enviadaEm = new Date().toISOString(); ctx.mudou(); await salvar(v); ctx.redesenhar(); }
      aviso(r === 'compartilhado' ? 'Compartilhado. Assunto e mensagem copiados: cole no e-mail se o app não preencher.' : 'PDF baixado. Anexe-o ao e-mail que foi aberto.', 'ok', 7000);
    } catch (e) { aviso('Não foi possível compartilhar: ' + (e as Error).message, 'erro', 8000); }
  };
  const ver = async (interno: boolean) => {
    if (pend.bloqueios.length) { aviso('Resolva as pendências em vermelho antes de gerar o PDF.', 'erro'); return; }
    const aba = preabrir();
    const b = await gerar(interno);
    if (b) abrir(b, nomeArquivo(v, interno), aba); else aba?.close();
  };
  const salvarArq = async (interno: boolean) => { const b = await gerar(interno); if (b) baixar(b, nomeArquivo(v, interno)); };

  const email = h('details', { class: 'cartao' },
    h('summary', null, icone('envelope'), 'E-mail (assunto e mensagem)'),
    h('div', { class: 'campo' }, h('label', { for: 'eto' }, 'Para'), h('input', { id: 'eto', type: 'email', inputmode: 'email', placeholder: v.f.demail || 'e-mail do declarante', value: v.mail.to, oninput: (e: Event) => { v.mail.to = (e.target as HTMLInputElement).value; ctx.mudou(); } })),
    h('div', { class: 'campo' }, h('label', { for: 'ecc' }, 'Cópia (opcional)'), h('input', { id: 'ecc', type: 'email', inputmode: 'email', value: v.mail.cc, oninput: (e: Event) => { v.mail.cc = (e.target as HTMLInputElement).value; ctx.mudou(); } })),
    h('div', { class: 'campo' }, h('label', { for: 'esub' }, 'Assunto'), h('input', { id: 'esub', value: v.mail.sub, oninput: (e: Event) => { v.mail.sub = (e.target as HTMLInputElement).value; v.mail.editSub = true; ctx.mudou(); } })),
    (() => { const t = h('textarea', { id: 'ebody', rows: 10, oninput: (e: Event) => { v.mail.body = (e.target as HTMLTextAreaElement).value; v.mail.editBody = true; ctx.mudou(); } }); t.value = v.mail.body; return h('div', { class: 'campo' }, h('label', { for: 'ebody' }, 'Mensagem'), t); })(),
    h('button', { type: 'button', class: 'btn mini', onclick: () => { v.mail.editSub = v.mail.editBody = false; ctx.mudou(); ctx.redesenhar(); } }, 'Voltar ao texto automático'),
    h('p', { class: 'nota' }, 'Assunto e mensagem se montam com os dados enquanto você não os edita.'));

  const para = destino().to;
  return secao(
    h('p', { class: 'situacao' }, h('strong', null, 'Situação: '), situacao),
    lista(pend.bloqueios, 'bloq', 'Impede gerar o PDF'),
    lista(pend.alertas, 'alerta', 'Atenção'),
    !pend.bloqueios.length && !pend.alertas.length ? h('p', { class: 'pend ok' }, icone('ok', 20), 'Tudo preenchido.') : null,
    h('div', { class: 'cartao' },
      h('h3', null, 'PDF do cliente'),
      h('p', { class: 'nota' }, para ? `Para: ${para}${emailValido(para) ? '' : ' (e-mail inválido)'}` : 'Sem e-mail do declarante: escolha o destinatário no app que abrir.'),
      h('button', { type: 'button', class: 'btn pri grande', onclick: () => enviar(false) }, icone(temShare ? 'compartilhar' : 'envelope'), temShare ? 'Gerar e compartilhar' : 'Baixar e abrir e-mail'),
      h('div', { class: 'grade' },
        h('button', { type: 'button', class: 'btn', onclick: () => ver(false) }, icone('olho'), 'Ver PDF'),
        h('button', { type: 'button', class: 'btn', onclick: () => salvarArq(false) }, icone('baixar'), 'Baixar'))),
    h('div', { class: 'cartao' },
      h('h3', null, 'PDF interno'),
      h('p', { class: 'nota' }, 'Com a avaliação preliminar. Não encaminhar ao declarante.'),
      h('div', { class: 'grade' },
        temShare ? h('button', { type: 'button', class: 'btn', onclick: () => enviar(true) }, icone('compartilhar'), 'Compartilhar') : null,
        h('button', { type: 'button', class: 'btn', onclick: () => ver(true) }, icone('olho'), 'Ver PDF'),
        h('button', { type: 'button', class: 'btn', onclick: () => salvarArq(true) }, icone('baixar'), 'Baixar'))),
    email);
}
