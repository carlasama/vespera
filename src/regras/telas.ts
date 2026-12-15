import { paraMinutos } from './tema';
import { minutosDoDia } from './dias';

export type Tela = 'momento' | 'dia-resolvido' | 'noite' | 'boa-noite';

/** Quanto antes da hora do hábito a tela do momento já aparece. */
export const ANTECEDENCIA_MOMENTO_MIN = 60;

interface Entrada {
  agora: Date;
  inicioNoite: string;
  horaHabito: string;
  /** Hoje já tem "fiz" ou "hoje não deu"? */
  hojeResolvido: boolean;
  /** Já tocou "fui deitar" na véspera que está sendo preparada? */
  foiDeitar: boolean;
}

function dentro(m: number, de: number, ate: number): boolean {
  return de <= ate ? m >= de && m < ate : m >= de || m < ate;
}

/**
 * Qual tela abre quando a pessoa abre o app.
 * Da hora do hábito (menos 1h) até o início da noite: o momento do hábito.
 * No resto do tempo: a noite, a véspera.
 */
export function qualTela({ agora, inicioNoite, horaHabito, hojeResolvido, foiDeitar }: Entrada): Tela {
  const m = minutosDoDia(agora);
  const inicioMomento = (paraMinutos(horaHabito) - ANTECEDENCIA_MOMENTO_MIN + 1440) % 1440;
  if (dentro(m, inicioMomento, paraMinutos(inicioNoite))) {
    return hojeResolvido ? 'dia-resolvido' : 'momento';
  }
  return foiDeitar ? 'boa-noite' : 'noite';
}
