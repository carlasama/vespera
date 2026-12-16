import type { PlanoDeitar } from '../regras/deitar';
import type { Config, Habito, ItemVespera, Motivo, Registro, Resultado, StatusHabito, Tabela } from './db';

/**
 * Tradução entre o formato do aparelho (Dexie) e o do servidor (Postgres, ver supabase/migrations).
 * Funções puras: o que sai daqui é exatamente o que vai para a rede, e nada mais.
 */

export interface LinhaPerfil {
  evening_start: string;
  bedtime: string;
  bedtime_plan: PlanoDeitar | null;
  bedtime_plan_declined: boolean;
  consented_at: string;
  created_at: string;
  updated_at: string;
}

export interface LinhaHabito {
  id: string;
  name: string;
  minimal_version: string;
  trigger_cue: string;
  habit_time: string;
  first_action: string;
  status: StatusHabito;
  started_on: string;
  updated_at: string;
}

export interface LinhaItem {
  id: string;
  habit_id: string;
  text: string;
  position: number;
  active: boolean;
  updated_at: string;
}

export interface LinhaRegistro {
  id: string;
  habit_id: string;
  day: string;
  prepared_item_ids: string[];
  went_to_bed_at: string | null;
  result: Resultado | null;
  reason: Motivo | null;
  logged_at: string | null;
  updated_at: string;
}

/** Datas do servidor no mesmo formato do aparelho ("…T09:00:00.000Z"). */
const iso = (d: string) => new Date(d).toISOString();

/** Tabela local → tabela no servidor, na ordem em que precisam ser enviadas (o hábito antes dos itens e registros). */
export const TABELAS: { local: Tabela; remota: string; chave: string }[] = [
  { local: 'config', remota: 'profiles', chave: 'user_id' },
  { local: 'habitos', remota: 'habits', chave: 'id' },
  { local: 'itensVespera', remota: 'prep_items', chave: 'id' },
  { local: 'registros', remota: 'day_logs', chave: 'id' },
];

export function perfilParaServidor(c: Config, consentiuEm: string): LinhaPerfil {
  return {
    evening_start: c.inicioNoite,
    bedtime: c.horaDeitar,
    bedtime_plan: c.planoDeitar ?? null,
    bedtime_plan_declined: !!c.planoDeitarRecusado,
    consented_at: consentiuEm,
    created_at: c.criadoEm,
    updated_at: c.atualizadoEm,
  };
}

export function perfilDoServidor(l: LinhaPerfil): Config {
  const c: Config = {
    id: 'eu',
    inicioNoite: l.evening_start,
    horaDeitar: l.bedtime,
    criadoEm: iso(l.created_at),
    atualizadoEm: iso(l.updated_at),
  };
  if (l.bedtime_plan) c.planoDeitar = l.bedtime_plan;
  if (l.bedtime_plan_declined) c.planoDeitarRecusado = true;
  return c;
}

export function habitoParaServidor(h: Habito): LinhaHabito {
  return {
    id: h.id,
    name: h.nome,
    minimal_version: h.versaoMinima,
    trigger_cue: h.gatilho,
    habit_time: h.horaHabito,
    first_action: h.primeiraAcao,
    status: h.status,
    started_on: h.comecouEm,
    updated_at: h.atualizadoEm,
  };
}

export function habitoDoServidor(l: LinhaHabito): Habito {
  return {
    id: l.id,
    nome: l.name,
    versaoMinima: l.minimal_version,
    gatilho: l.trigger_cue,
    horaHabito: l.habit_time,
    primeiraAcao: l.first_action,
    status: l.status,
    comecouEm: l.started_on,
    atualizadoEm: iso(l.updated_at),
  };
}

export function itemParaServidor(i: ItemVespera): LinhaItem {
  return { id: i.id, habit_id: i.habitoId, text: i.texto, position: i.ordem, active: i.ativo, updated_at: i.atualizadoEm };
}

export function itemDoServidor(l: LinhaItem): ItemVespera {
  return { id: l.id, habitoId: l.habit_id, texto: l.text, ordem: l.position, ativo: l.active, atualizadoEm: iso(l.updated_at) };
}

export function registroParaServidor(r: Registro): LinhaRegistro {
  return {
    id: r.id,
    habit_id: r.habitoId,
    day: r.dia,
    prepared_item_ids: r.itensFeitos,
    went_to_bed_at: r.fuiDeitarEm ?? null,
    result: r.resultado ?? null,
    reason: r.motivo ?? null,
    logged_at: r.registradoEm ?? null,
    updated_at: r.atualizadoEm,
  };
}

export function registroDoServidor(l: LinhaRegistro): Registro {
  const r: Registro = { id: l.id, habitoId: l.habit_id, dia: l.day, itensFeitos: l.prepared_item_ids ?? [], atualizadoEm: iso(l.updated_at) };
  if (l.went_to_bed_at) r.fuiDeitarEm = iso(l.went_to_bed_at);
  if (l.result) r.resultado = l.result;
  if (l.reason) r.motivo = l.reason;
  if (l.logged_at) r.registradoEm = iso(l.logged_at);
  return r;
}

/**
 * A mudança mais recente vence. O servidor devolve datas como "2026-12-16T09:00:00+00:00";
 * o aparelho guarda "2026-12-16T09:00:00.000Z": por isso compara como instante, não como texto.
 */
export function remotoEhMaisNovo(remoto: string, local: string | undefined): boolean {
  return !local || Date.parse(remoto) > Date.parse(local);
}
