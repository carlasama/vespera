import { db, type Habito, type Motivo, type Registro } from './db';
import { dataLocal } from '../regras/dias';
import { deitarSugerido, PLANO_PADRAO } from '../regras/deitar';

const agoraISO = () => new Date().toISOString();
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
  };
  await db.transaction('rw', db.habitos, db.itensVespera, db.config, async () => {
    await db.habitos.add(habito);
    await db.itensVespera.bulkAdd(
      novo.itensVespera.map((texto, ordem) => ({ id: crypto.randomUUID(), habitoId: habito.id, texto, ordem, ativo: true })),
    );
    const config = await db.config.get('eu');
    if (!config) {
      await db.config.add({ id: 'eu', inicioNoite: '21:30', horaDeitar: deitarSugerido(novo.horaHabito), criadoEm: agoraISO() });
    }
  });
}

async function alterarRegistro(habitoId: string, dia: string, mudar: (r: Registro) => void): Promise<void> {
  await db.transaction('rw', db.registros, async () => {
    const id = idRegistro(habitoId, dia);
    const r: Registro = (await db.registros.get(id)) ?? { id, habitoId, dia, itensFeitos: [], atualizadoEm: agoraISO() };
    mudar(r);
    r.atualizadoEm = agoraISO();
    await db.registros.put(r);
  });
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
  await db.config.update('eu', {
    planoDeitar: { inicio: horaAtual, meta, ...PLANO_PADRAO, comecouEm: noite },
    planoDeitarRecusado: false,
  });
}

export async function recusarPlanoDeitar(): Promise<void> {
  await db.config.update('eu', { planoDeitarRecusado: true });
}

export async function mudarHoraDeitar(hora: string): Promise<void> {
  await db.config.update('eu', { horaDeitar: hora });
}
