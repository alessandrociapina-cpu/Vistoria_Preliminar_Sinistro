/* Armazenamento no aparelho (IndexedDB). Nada sai daqui até o usuário compartilhar o PDF. */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { hidratar, novoId, hojeISO, horaAgora, type Perfil, type Vistoria } from './model';

export interface Ajustes {
  /** lembrar de apagar vistorias enviadas há mais de N dias */
  diasApagar: number;
  /** registrar latitude e longitude nas fotos */
  localizacao: boolean;
}
export const AJUSTES_PADRAO: Ajustes = { diasApagar: 30, localizacao: true };

export interface ArquivoGuardado { nome: string; tipo: string; dados: ArrayBuffer }

interface Esquema extends DBSchema {
  vistorias: { key: string; value: Vistoria; indexes: { atualizadaEm: string } };
  fotos: { key: string; value: { id: string; vistoriaId: string; blob: Blob }; indexes: { vistoriaId: string } };
  config: { key: string; value: unknown };
}

let dbp: Promise<IDBPDatabase<Esquema>> | undefined;
const db = () => (dbp ??= openDB<Esquema>('vistoria-preliminar-ovms', 1, {
  upgrade(d) {
    const v = d.createObjectStore('vistorias', { keyPath: 'id' });
    v.createIndex('atualizadaEm', 'atualizadaEm');
    const f = d.createObjectStore('fotos', { keyPath: 'id' });
    f.createIndex('vistoriaId', 'vistoriaId');
    d.createObjectStore('config');
  },
}));

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export async function pedirPersistencia() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* sem suporte */ }
}

export async function listar(): Promise<Vistoria[]> {
  const all = (await (await db()).getAll('vistorias')).map(hidratar);
  return all.sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm));
}
export async function obter(id: string) {
  const v = await (await db()).get('vistorias', id);
  return v ? hidratar(v) : v;
}
export async function salvar(v: Vistoria) {
  v.atualizadaEm = new Date().toISOString();
  await (await db()).put('vistorias', structuredClone(v));
}
export async function excluir(id: string) {
  const d = await db();
  const tx = d.transaction(['vistorias', 'fotos'], 'readwrite');
  const ids = await tx.objectStore('fotos').index('vistoriaId').getAllKeys(id);
  await Promise.all([...ids.map(k => tx.objectStore('fotos').delete(k)), tx.objectStore('vistorias').delete(id)]);
  await tx.done;
}

export async function salvarFoto(id: string, vistoriaId: string, blob: Blob) { await (await db()).put('fotos', { id, vistoriaId, blob }); }
export const obterFoto = async (id: string) => (await (await db()).get('fotos', id))?.blob;
export async function excluirFoto(id: string) { await (await db()).delete('fotos', id); }

/** Cópia com novo id, sem assinaturas e com a data e a hora de agora. As fotos são copiadas. */
export async function duplicar(id: string): Promise<Vistoria | undefined> {
  const v = await obter(id);
  if (!v) return;
  const agora = new Date();
  const c: Vistoria = structuredClone(v);
  c.id = novoId(); c.criadaEm = agora.toISOString(); c.status = 'rascunho';
  delete c.pdfEm; delete c.enviadaEm; delete c.sdInvalida;
  c.sig = {}; c.f.dtv = hojeISO(agora); c.f.hrv = horaAgora(agora); c.f.nass = false; c.f.nmot = '';
  for (const f of c.fotos) {
    const blob = await obterFoto(f.id);
    f.id = novoId();
    if (blob) await salvarFoto(f.id, c.id, blob);
  }
  await salvar(c);
  return c;
}

export async function lerConfig<T>(k: string): Promise<T | undefined> { return (await (await db()).get('config', k)) as T | undefined; }
export async function gravarConfig(k: string, v: unknown) { await (await db()).put('config', v, k); }
export async function apagarConfig(k: string) { await (await db()).delete('config', k); }

export const lerPerfil = () => lerConfig<Perfil>('perfil');
export const gravarPerfil = (p: Perfil) => gravarConfig('perfil', p);
export const lerAjustes = async (): Promise<Ajustes> => ({ ...AJUSTES_PADRAO, ...(await lerConfig<Partial<Ajustes>>('ajustes')) });
export const gravarAjustes = (a: Ajustes) => gravarConfig('ajustes', a);

/** Vistorias enviadas há mais de N dias. */
export function antigasEnviadas(lista: Vistoria[], dias: number, agora = Date.now()) {
  return lista.filter(v => v.status === 'enviada' && v.enviadaEm && agora - Date.parse(v.enviadaEm) > dias * 864e5);
}
