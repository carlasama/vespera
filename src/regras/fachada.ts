import { diasEntre, somarDias } from './dias';

/** Um ciclo de formação de hábito tem cerca de 66 dias: 66 janelas no castelo. */
export const JANELAS_DO_CICLO = 66;

export type EstadoJanela = 'acesa' | 'apagada' | 'hoje' | 'futura';

export interface JanelaDoCiclo {
  dia: string;
  estado: EstadoJanela;
}

export interface Fachada {
  janelas: JanelaDoCiclo[];
  /** Ciclo atual, a partir de 1. */
  ciclo: number;
  /** Posição do dia atual no ciclo, a partir de 1. */
  diaDoCiclo: number;
  acesas: number;
}

interface RegistroMinimo {
  dia: string;
  resultado?: 'fiz' | 'nao-deu';
}

/**
 * Monta a fachada do castelo: uma janela por dia do ciclo.
 * O ciclo começa no primeiro dia com registro (ou no dia atual, se ainda não há nenhum),
 * para que ninguém comece já com uma janela apagada.
 * Acesa = fez. Apagada = dia que passou sem "fiz", ou hoje depois de "hoje não deu" (sem punição: só não acendeu).
 */
export function montarFachada(registros: RegistroMinimo[], diaAtual: string): Fachada {
  const inicioGeral = registros.reduce((min, r) => (r.dia < min ? r.dia : min), diaAtual);
  const passados = Math.max(0, diasEntre(inicioGeral, diaAtual));
  const ciclo = Math.floor(passados / JANELAS_DO_CICLO) + 1;
  const inicio = somarDias(inicioGeral, (ciclo - 1) * JANELAS_DO_CICLO);
  const fizeram = new Set(registros.filter((r) => r.resultado === 'fiz').map((r) => r.dia));
  const hojeNaoDeu = registros.some((r) => r.dia === diaAtual && r.resultado === 'nao-deu');

  const janelas: JanelaDoCiclo[] = [];
  for (let i = 0; i < JANELAS_DO_CICLO; i++) {
    const dia = somarDias(inicio, i);
    let estado: EstadoJanela;
    if (fizeram.has(dia)) estado = 'acesa';
    else if (dia === diaAtual) estado = hojeNaoDeu ? 'apagada' : 'hoje';
    else if (dia < diaAtual) estado = 'apagada';
    else estado = 'futura';
    janelas.push({ dia, estado });
  }
  return {
    janelas,
    ciclo,
    diaDoCiclo: diasEntre(inicio, diaAtual) + 1,
    acesas: janelas.filter((j) => j.estado === 'acesa').length,
  };
}
