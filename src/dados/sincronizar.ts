import { useSyncExternalStore } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { db, type Conta, type Habito, type Pendente, type Tabela } from './db';
import {
  habitoDoServidor,
  habitoParaServidor,
  itemDoServidor,
  itemParaServidor,
  perfilDoServidor,
  perfilParaServidor,
  registroDoServidor,
  registroParaServidor,
  remotoEhMaisNovo,
  TABELAS,
  type LinhaHabito,
  type LinhaItem,
  type LinhaPerfil,
  type LinhaRegistro,
} from './mapear';
import { nuvem, nuvemDisponivel } from './nuvem';

/*
 * Sincronização "o aparelho primeiro":
 * 1. Todo toque é salvo no aparelho e entra na fila `pendentes` (acoes.ts).
 * 2. Com conta e internet, a fila é enviada; o servidor guarda a versão mais recente de cada linha.
 * 3. Depois, o aparelho busca o que mudou no servidor desde a última vez (outro celular, por exemplo)
 *    e fica com a versão mais recente de cada linha.
 * Sem internet, nada trava: a fila espera.
 */

export type EstadoNuvem =
  | { fase: 'sem-conta' }
  | { fase: 'sincronizando' }
  | { fase: 'ok'; em: string }
  | { fase: 'offline' }
  | { fase: 'entrar-de-novo' }
  | { fase: 'erro' };

let estado: EstadoNuvem = { fase: 'sem-conta' };
const ouvintes = new Set<() => void>();
function mudarEstado(novo: EstadoNuvem) {
  estado = novo;
  ouvintes.forEach((f) => f());
}

/** Estado da sincronização, para a tela de conta. */
export function useEstadoNuvem(): EstadoNuvem {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
  );
}

// ---------- Quando sincronizar ----------

let espera: number | undefined;
/** Chamado depois de cada toque: junta toques próximos num envio só. */
export function avisarMudanca(): void {
  if (!nuvemDisponivel) return;
  window.clearTimeout(espera);
  espera = window.setTimeout(() => void sincronizar(), 1500);
}

let rodando: Promise<void> | null = null;
let deNovo = false;

/** Sincroniza agora. Se já estiver sincronizando, roda mais uma vez no fim. Nunca lança erro. */
export function sincronizar(): Promise<void> {
  if (rodando) {
    deNovo = true;
    return rodando;
  }
  rodando = (async () => {
    try {
      do {
        deNovo = false;
        await umaRodada();
      } while (deNovo);
    } finally {
      rodando = null;
    }
  })();
  return rodando;
}

async function umaRodada(): Promise<void> {
  const conta = nuvemDisponivel ? await db.meta.get('conta') : undefined;
  if (!conta) return mudarEstado({ fase: 'sem-conta' });
  if (!navigator.onLine) return mudarEstado({ fase: 'offline' });
  mudarEstado({ fase: 'sincronizando' });
  try {
    const c = await nuvem();
    const { data } = await c.auth.getSession();
    if (!data.session) return mudarEstado({ fase: 'entrar-de-novo' });
    await enviar(c, conta);
    await receber(c, conta);
    if (deNovo || (await db.pendentes.count())) return; // ainda tem coisa: a próxima rodada fecha
    const em = new Date().toISOString();
    await db.meta.update('conta', { sincronizadoEm: em });
    mudarEstado({ fase: 'ok', em });
  } catch (e) {
    mudarEstado(navigator.onLine && !(e instanceof TypeError) ? { fase: 'erro' } : { fase: 'offline' });
  }
}

// ---------- Enviar ----------

async function linhasParaEnviar(tabela: Tabela, ids: string[], conta: Conta): Promise<object[]> {
  const dono = { user_id: conta.userId };
  switch (tabela) {
    case 'config': {
      const c = await db.config.get('eu');
      return c ? [{ ...dono, ...perfilParaServidor(c, conta.consentiuEm) }] : [];
    }
    case 'habitos': {
      const hs = (await db.habitos.bulkGet(ids)).filter((h): h is Habito => !!h);
      // Quem deixa de ser "ativo" vai antes: o servidor aceita só um ativo por pessoa.
      hs.sort((a, b) => Number(a.status === 'ativo') - Number(b.status === 'ativo'));
      return hs.map((h) => ({ ...dono, ...habitoParaServidor(h) }));
    }
    case 'itensVespera':
      return (await db.itensVespera.bulkGet(ids)).flatMap((i) => (i ? [{ ...dono, ...itemParaServidor(i) }] : []));
    case 'registros':
      return (await db.registros.bulkGet(ids)).flatMap((r) => (r ? [{ ...dono, ...registroParaServidor(r) }] : []));
  }
}

async function enviar(c: SupabaseClient, conta: Conta): Promise<void> {
  const fila = await db.pendentes.toArray();
  for (const t of TABELAS) {
    const daqui = fila.filter((p) => p.tabela === t.local);
    if (!daqui.length) continue;
    const linhas = await linhasParaEnviar(t.local, daqui.map((p) => p.id), conta);
    if (linhas.length) {
      const { error } = await c.from(t.remota).upsert(linhas, { onConflict: t.chave });
      if (error) throw new Error(error.message);
    }
    await tirarDaFila(daqui);
  }
}

/** Tira da fila só o que não mudou de novo enquanto era enviado. */
async function tirarDaFila(enviados: Pendente[]): Promise<void> {
  await db.transaction('rw', db.pendentes, async () => {
    for (const p of enviados) {
      const atual = await db.pendentes.get(p.chave);
      if (atual?.marcadaEm === p.marcadaEm) await db.pendentes.delete(p.chave);
    }
  });
}

// ---------- Receber ----------

/** Folga ao buscar mudanças: duas gravações quase simultâneas no servidor podem aparecer fora de ordem. */
const FOLGA_MS = 5 * 60_000;
const PAGINA = 500;

interface Recebido {
  /** Hábitos ativos que vieram do servidor nesta rodada. */
  habitosAtivos: Set<string>;
}

async function receber(c: SupabaseClient, conta: Conta): Promise<Recebido> {
  const desde = conta.recebidoAte ? new Date(Date.parse(conta.recebidoAte) - FOLGA_MS).toISOString() : '1970-01-01T00:00:00Z';
  let ate = conta.recebidoAte;
  const recebido: Recebido = { habitosAtivos: new Set() };

  for (const t of TABELAS) {
    for (let de = 0; ; de += PAGINA) {
      const { data, error } = await c
        .from(t.remota)
        .select('*')
        .gt('changed_at', desde)
        .order('changed_at', { ascending: true })
        .range(de, de + PAGINA - 1);
      if (error) throw new Error(error.message);
      const linhas = (data ?? []) as ({ changed_at: string } & Record<string, unknown>)[];
      await aplicar(t.local, linhas, recebido);
      for (const l of linhas) if (!ate || Date.parse(l.changed_at) > Date.parse(ate)) ate = l.changed_at;
      if (linhas.length < PAGINA) break;
    }
  }
  if (ate) await db.meta.update('conta', { recebidoAte: ate });
  return recebido;
}

async function aplicar(tabela: Tabela, linhas: Record<string, unknown>[], recebido: Recebido): Promise<void> {
  if (!linhas.length) return;
  await db.transaction('rw', [db.config, db.habitos, db.itensVespera, db.registros, db.pendentes], async () => {
    for (const l of linhas) {
      const atualizado = l.updated_at as string;
      switch (tabela) {
        case 'config': {
          const local = await db.config.get('eu');
          if (remotoEhMaisNovo(atualizado, local?.atualizadoEm)) {
            await db.config.put(perfilDoServidor(l as unknown as LinhaPerfil));
            await db.pendentes.delete('config:eu');
          }
          break;
        }
        case 'habitos': {
          const h = habitoDoServidor(l as unknown as LinhaHabito);
          if (h.status === 'ativo') recebido.habitosAtivos.add(h.id);
          const local = await db.habitos.get(h.id);
          if (remotoEhMaisNovo(atualizado, local?.atualizadoEm)) {
            await db.habitos.put(h);
            await db.pendentes.delete(`habitos:${h.id}`);
          }
          break;
        }
        case 'itensVespera': {
          const i = itemDoServidor(l as unknown as LinhaItem);
          const local = await db.itensVespera.get(i.id);
          if (remotoEhMaisNovo(atualizado, local?.atualizadoEm)) {
            await db.itensVespera.put(i);
            await db.pendentes.delete(`itensVespera:${i.id}`);
          }
          break;
        }
        case 'registros': {
          const r = registroDoServidor(l as unknown as LinhaRegistro);
          const local = await db.registros.get(r.id);
          if (remotoEhMaisNovo(atualizado, local?.atualizadoEm)) {
            await db.registros.put(r);
            await db.pendentes.delete(`registros:${r.id}`);
          }
          break;
        }
      }
    }
  });
}

// ---------- Ligar e desligar a conta neste aparelho ----------

/**
 * Depois do código confirmado: traz o que já existe na conta, junta com o que está no aparelho
 * e envia o resto. Se a conta já tem um hábito ativo, um hábito ativo criado só neste aparelho
 * é arquivado (nada é apagado): um hábito por vez.
 */
export async function ligarConta(userId: string, email: string, consentiuEm: string): Promise<void> {
  const anterior = await db.meta.get('conta');
  const mesmaPessoa = anterior?.userId === userId;
  await db.meta.put({ id: 'conta', userId, email, consentiuEm, recebidoAte: mesmaPessoa ? anterior?.recebidoAte : undefined });
  mudarEstado({ fase: 'sincronizando' });
  const c = await nuvem();
  const conta = (await db.meta.get('conta'))!;
  const { habitosAtivos } = await receber(c, conta);

  const agora = new Date().toISOString();
  await db.transaction('rw', [db.config, db.habitos, db.itensVespera, db.registros, db.pendentes], async () => {
    if (habitosAtivos.size) {
      const sobrando = (await db.habitos.where('status').equals('ativo').toArray()).filter((h) => !habitosAtivos.has(h.id));
      for (const h of sobrando) await db.habitos.update(h.id, { status: 'arquivado', atualizadoEm: agora });
    }
    // Tudo o que está no aparelho vai para a conta (o servidor fica com a versão mais recente).
    const marcar = (tabela: Tabela, ids: string[]) =>
      db.pendentes.bulkPut(ids.map((id) => ({ chave: `${tabela}:${id}`, tabela, id, marcadaEm: agora })));
    if (await db.config.get('eu')) await marcar('config', ['eu']);
    await marcar('habitos', (await db.habitos.toCollection().primaryKeys()) as string[]);
    await marcar('itensVespera', (await db.itensVespera.toCollection().primaryKeys()) as string[]);
    await marcar('registros', (await db.registros.toCollection().primaryKeys()) as string[]);
  });
  await sincronizar();
}

/** Sai da conta neste aparelho. Os dados continuam no aparelho. */
export async function sairDaConta(): Promise<void> {
  try {
    const c = await nuvem();
    await c.auth.signOut({ scope: 'local' });
  } finally {
    await db.meta.delete('conta');
    mudarEstado({ fase: 'sem-conta' });
  }
}

/** Apaga a conta e tudo o que está no servidor, na hora. O que está no aparelho continua aqui. */
export async function apagarConta(): Promise<void> {
  const c = await nuvem();
  const { error } = await c.rpc('delete_my_account');
  if (error) throw new Error(error.message);
  await c.auth.signOut({ scope: 'local' }).catch(() => undefined);
  await db.meta.delete('conta');
  mudarEstado({ fase: 'sem-conta' });
}

// ---------- Login por código ----------

export type FalhaLogin = 'sem-internet' | 'codigo-invalido' | 'muitos-pedidos' | 'outra';

export class ErroLogin extends Error {
  constructor(public motivo: FalhaLogin) {
    super(motivo);
  }
}

function motivoDoErro(e: { status?: number; code?: string } | null | undefined): FalhaLogin {
  if (!navigator.onLine) return 'sem-internet';
  if (e?.status === 429 || e?.code === 'over_email_send_rate_limit' || e?.code === 'over_request_rate_limit') return 'muitos-pedidos';
  if (e?.code === 'otp_expired' || e?.status === 401 || e?.status === 403) return 'codigo-invalido';
  if (e?.status === 0 || e?.status === undefined) return 'sem-internet';
  return 'outra';
}

/** Manda o código de login para o e-mail (cria a conta se ainda não existir). */
export async function enviarCodigo(email: string): Promise<void> {
  if (!navigator.onLine) throw new ErroLogin('sem-internet');
  const c = await nuvem().catch(() => {
    throw new ErroLogin('sem-internet');
  });
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw new ErroLogin(motivoDoErro(error));
}

/** Confirma o código e liga a conta neste aparelho. */
export async function confirmarCodigo(email: string, codigo: string, consentiuEm: string): Promise<void> {
  if (!navigator.onLine) throw new ErroLogin('sem-internet');
  const c = await nuvem();
  const { data, error } = await c.auth.verifyOtp({ email, token: codigo, type: 'email' });
  if (error || !data.user) throw new ErroLogin(motivoDoErro(error));
  await ligarConta(data.user.id, data.user.email ?? email, consentiuEm);
}

/** Todos os dados do aparelho num arquivo JSON (direito de acesso e portabilidade, LGPD). */
export async function exportarDados(): Promise<Blob> {
  const [config, habitos, itensVespera, registros] = await Promise.all([
    db.config.toArray(),
    db.habitos.toArray(),
    db.itensVespera.toArray(),
    db.registros.toArray(),
  ]);
  const conta = await db.meta.get('conta');
  const dados = {
    app: 'Véspera',
    exportadoEm: new Date().toISOString(),
    conta: conta ? { email: conta.email, consentiuEm: conta.consentiuEm } : null,
    config,
    habitos,
    itensVespera,
    registros,
  };
  return new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
}
