import Dexie, { type EntityTable } from 'dexie';
import type { PlanoDeitar } from '../regras/deitar';

/**
 * Banco local no aparelho (IndexedDB). Tudo é salvo aqui primeiro, na hora do toque,
 * para funcionar sem internet. A sincronização com o servidor entra na fase 2.
 * Ids são UUIDs para facilitar essa sincronização.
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
}

export interface ItemVespera {
  id: string;
  habitoId: string;
  texto: string;
  ordem: number;
  ativo: boolean;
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

export class BancoVespera extends Dexie {
  config!: EntityTable<Config, 'id'>;
  habitos!: EntityTable<Habito, 'id'>;
  itensVespera!: EntityTable<ItemVespera, 'id'>;
  registros!: EntityTable<Registro, 'id'>;

  constructor() {
    super('vespera');
    this.version(1).stores({
      config: 'id',
      habitos: 'id, status',
      itensVespera: 'id, habitoId',
      registros: 'id, habitoId, dia',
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
