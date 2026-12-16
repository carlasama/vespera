import { db, type Config, type Habito, type Motivo, type Registro, type Tabela } from './db';
import { dataLocal } from '../regras/dias';
import { deitarSugerido, PLANO_PADRAO } from '../regras/deitar';
import { avisarMudanca } from './sincronizar';

const agoraISO = () => new Date().toISOString();

/** Põe a linha na fila de envio. Chamar dentro de uma transação que inclua db.pendentes. */
export function marcarPendente(tabela: Tabela, id: string): Promise<string> {
  return db.pendentes.put({ chave: `${tabela}:${id}`, tabela, id, marcadaEm: agoraISO() });
}
const idRegistro = (habitoId: string, dia: string) => `${habitoId}:${dia}`;

export interface NovoHabito {
  nome: string;
  versaoMinima: string;
  gatilho: string;
  horaHabito: string;
  primeiraAcao: string;
  itensVespera: string[];
}

/** Fim do começo: salva o hábito, o checklist e a configuração inicial. */
export async function criarHabito(novo: NovoHabito): Promise<void> {
  const habito: Habito = {
    id: crypto.randomUUID(),
    nome: novo.nome,
    versaoMinima: novo.versaoMinima,
    gatilho: novo.gatilho,
    horaHabito: novo.horaHabito,
    primeiraAcao: novo.primeiraAcao,
    status: 'ativo',
    comecouEm: dataLocal(new Date()),
    atualizadoEm: agoraISO(),
  };
  const itens = novo.itensVespera.map((texto, ordem) => ({
    id: crypto.randomUUID(),
    habitoId: habito.id,
    texto,
    ordem,
    ativo: true,
    atualizadoEm: agoraISO(),
  }));
  await db.transaction('rw', [db.habitos, db.itensVespera, db.config, db.pendentes], async () => {
    await db.habitos.add(habito);
    await marcarPendente('habitos', habito.id);
    await db.itensVespera.bulkAdd(itens);
    for (const i of itens) await marcarPendente('itensVespera', i.id);
    const config = await db.config.get('eu');
    if (!config) {
      const agora = agoraISO();
      await db.config.add({ id: 'eu', inicioNoite: '21:30', horaDeitar: deitarSugerido(novo.horaHabito), criadoEm: agora, atualizadoEm: agora });
      await marcarPendente('config', 'eu');
    }
  });
  avisarMudanca();
}

async function alterarRegistro(habitoId: string, dia: string, mudar: (r: Registro) => void): Promise<void> {
  await db.transaction('rw', db.registros, db.pendentes, async () => {
    const id = idRegistro(habitoId, dia);
    const r: Registro = (await db.registros.get(id)) ?? { id, habitoId, dia, itensFeitos: [], atualizadoEm: agoraISO() };
    mudar(r);
    r.atualizadoEm = agoraISO();
    await db.registros.put(r);
    await marcarPendente('registros', id);
  });
  avisarMudanca();
}

async function alterarConfig(mudanca: Partial<Omit<Config, 'id'>>): Promise<void> {
  await db.transaction('rw', db.config, db.pendentes, async () => {
    await db.config.update('eu', { ...mudanca, atualizadoEm: agoraISO() });
    await marcarPendente('config', 'eu');
  });
  avisarMudanca();
}

export function alternarItem(habitoId: string, dia: string, itemId: string): Promise<void> {
  return alterarRegistro(habitoId, dia, (r) => {
    r.itensFeitos = r.itensFeitos.includes(itemId) ? r.itensFeitos.filter((i) => i !== itemId) : [...r.itensFeitos, itemId];
  });
}

export function fuiDeitar(habitoId: string, dia: string): Promise<void> {
  return alterarRegistro(habitoId, dia, (r) => {
    r.fuiDeitarEm = agoraISO();
  });
}

export function registrarFiz(habitoId: string, dia: string): Promise<void> {
  return alterarRegistro(habitoId, dia, (r) => {
    r.resultado = 'fiz';
    r.motivo = undefined;
    r.registradoEm = agoraISO();
  });
}

export function registrarNaoDeu(habitoId: string, dia: string): Promise<void> {
  return alterarRegistro(habitoId, dia, (r) => {
    r.resultado = 'nao-deu';
    r.registradoEm = agoraISO();
  });
}

export function registrarMotivo(habitoId: string, dia: string, motivo: Motivo): Promise<void> {
  return alterarRegistro(habitoId, dia, (r) => {
    r.motivo = motivo;
  });
}

/** Desfaz o registro do dia (tocou sem querer). */
export function desfazerResultado(habitoId: string, dia: string): Promise<void> {
  return alterarRegistro(habitoId, dia, (r) => {
    r.resultado = undefined;
    r.motivo = undefined;
    r.registradoEm = undefined;
  });
}

export async function aceitarPlanoDeitar(horaAtual: string, meta: string, noite: string): Promise<void> {
  await alterarConfig({
    planoDeitar: { inicio: horaAtual, meta, ...PLANO_PADRAO, comecouEm: noite },
    planoDeitarRecusado: false,
  });
}

export async function recusarPlanoDeitar(): Promise<void> {
  await alterarConfig({ planoDeitarRecusado: true });
}

export async function mudarHoraDeitar(hora: string): Promise<void> {
  await alterarConfig({ horaDeitar: hora });
}
