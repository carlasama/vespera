/**
 * Tema automático: escuro ("noite") do horário do lembrete da véspera até o
 * horário do hábito; claro ("dia") no resto do tempo.
 * Horários no formato "HH:MM", no fuso local da pessoa.
 */
export type Tema = 'noite' | 'dia';

export function paraMinutos(hhmm: string): number {
  const partes = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!partes) throw new Error(`Horário inválido: ${hhmm}`);
  const horas = Number(partes[1]);
  const minutos = Number(partes[2]);
  if (horas > 23 || minutos > 59) throw new Error(`Horário inválido: ${hhmm}`);
  return horas * 60 + minutos;
}

export function temaDoMomento(agora: Date, inicioNoite: string, horaHabito: string): Tema {
  const atual = agora.getHours() * 60 + agora.getMinutes();
  const inicio = paraMinutos(inicioNoite);
  const fim = paraMinutos(horaHabito);
  if (inicio === fim) return 'dia';
  // A noite pode atravessar a meia-noite (ex.: 21:30 → 06:00) ou não (ex.: 01:00 → 07:00).
  const ehNoite = inicio < fim ? atual >= inicio && atual < fim : atual >= inicio || atual < fim;
  return ehNoite ? 'noite' : 'dia';
}
