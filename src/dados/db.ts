import Dexie, { type EntityTable } from 'dexie';
import type { PlanoDeitar } from '../regras/deitar';

/**
 * Banco local no aparelho (IndexedDB). Tudo é salvo aqui primeiro, na hora do toque,
 * para funcionar sem internet. Com conta, cada mudança entra na fila `pendentes` e é enviada
 * ao servidor quando houver conexão (ver sincronizar.ts). Ids são UUIDs.
 */

export interface Config {
  id: 'eu';
  /** Horário do lembrete da véspera e início da noite, "HH:MM". */
  inicioNoite: string;
  /** Hora de deitar quando não há plano, "HH:MM". */
  horaDeitar: string;
  planoDeitar?: PlanoDeitar;
  /** A pessoa já respondeu "agora não" ao plano de deitar mais cedo. */
  planoDeitarRecusado?: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export type StatusHabito = 'ativo' | 'firme' | 'arquivado';

export interface Habito {
  id: string;
  nome: string;
  versaoMinima: string;
  gatilho: string;
  horaHabito: string;
  primeiraAcao: string;
  status: StatusHabito;
  /** AAAA-MM-DD */
  comecouEm: string;
  atualizadoEm: string;
}

export interface ItemVespera {
  id: string;
  habitoId: string;
  texto: string;
  ordem: number;
  ativo: boolean;
  atualizadoEm: string;
}

export type Resultado = 'fiz' | 'nao-deu';

export const MOTIVOS = ['Dormi mal', 'Imprevisto', 'Sem energia', 'Esqueci', 'Não preparei'] as const;
export type Motivo = (typeof MOTIVOS)[number];

/** Um registro por hábito por dia do hábito. A véspera de terça à noite fica no registro de quarta. */
export interface Registro {
  /** `${habitoId}:${dia}` */
  id: string;
  habitoId: string;
  /** Dia do hábito, AAAA-MM-DD */
  dia: string;
  itensFeitos: string[];
  fuiDeitarEm?: string;
  resultado?: Resultado;
  motivo?: Motivo;
  registradoEm?: string;
  atualizadoEm: string;
}

export type Tabela = 'config' | 'habitos' | 'itensVespera' | 'registros';

/** Uma linha mudada no aparelho que ainda não foi enviada ao servidor. */
export interface Pendente {
  /** `${tabela}:${id}` */
  chave: string;
  tabela: Tabela;
  id: string;
  /** Quando foi marcada; se mudar durante o envio, a linha continua pendente. */
  marcadaEm: string;
}

/** A conta ligada neste aparelho, se houver. A sessão do login fica com o cliente do Supabase. */
export interface Conta {
  id: 'conta';
  userId: string;
  email: string;
  /** Quando a pessoa marcou o consentimento neste aparelho (vai para profiles.consented_at). */
  consentiuEm: string;
  /** Até onde já buscamos mudanças do servidor (changed_at, hora do servidor). */
  recebidoAte?: string;
  /** Última sincronização completa, para mostrar em Conta. */
  sincronizadoEm?: string;
}

export class BancoVespera extends Dexie {
  config!: EntityTable<Config, 'id'>;
  habitos!: EntityTable<Habito, 'id'>;
  itensVespera!: EntityTable<ItemVespera, 'id'>;
  registros!: EntityTable<Registro, 'id'>;
  pendentes!: EntityTable<Pendente, 'chave'>;
  meta!: EntityTable<Conta, 'id'>;

  constructor() {
    super('vespera');
    this.version(1).stores({
      config: 'id',
      habitos: 'id, status',
      itensVespera: 'id, habitoId',
      registros: 'id, habitoId, dia',
    });
    // Fase 2: data de alteração em tudo (para sincronizar) e a fila do que falta enviar.
    this.version(2)
      .stores({ pendentes: 'chave, tabela', meta: 'id' })
      .upgrade(async (tx) => {
        const agora = new Date().toISOString();
        await tx.table('config').toCollection().modify((c: Config) => (c.atualizadoEm ??= agora));
        await tx.table('habitos').toCollection().modify((h: Habito) => (h.atualizadoEm ??= agora));
        await tx.table('itensVespera').toCollection().modify((i: ItemVespera) => (i.atualizadoEm ??= agora));
      });
  }
}

export const db = new BancoVespera();

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export async function pedirArmazenamentoPersistente(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // sem suporte: segue normal
  }
}
