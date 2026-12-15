import { paraMinutos } from './tema';

/** Data local no formato AAAA-MM-DD (sem fuso: o "dia" da pessoa). */
export function dataLocal(d: Date): string {
  const a = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${a}-${m}-${dia}`;
}

export function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.split('-').map(Number) as [number, number, number];
  return dataLocal(new Date(a, m - 1, d + dias));
}

export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = de.split('-').map(Number) as [number, number, number];
  const [a2, m2, d2] = ate.split('-').map(Number) as [number, number, number];
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

export function minutosDoDia(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

/**
 * O dia do hábito que a véspera prepara. Antes da hora do hábito (de madrugada),
 * ainda é a véspera de hoje; depois dela, já é a véspera de amanhã.
 * Ex.: hábito às 06:00 → às 23:00 de terça prepara quarta; à 01:00 de quarta, também quarta.
 */
export function diaDaVespera(agora: Date, horaHabito: string): string {
  const hoje = dataLocal(agora);
  return minutosDoDia(agora) < paraMinutos(horaHabito) ? hoje : somarDias(hoje, 1);
}
