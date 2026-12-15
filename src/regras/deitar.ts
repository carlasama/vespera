import { paraMinutos } from './tema';
import { diasEntre, somarDias } from './dias';

/** Plano de antecipar a hora de deitar aos poucos. */
export interface PlanoDeitar {
  /** Hora de deitar quando o plano começou, "HH:MM". */
  inicio: string;
  /** Até onde antecipar, "HH:MM". */
  meta: string;
  passoMin: number;
  aCadaDias: number;
  /** Data (AAAA-MM-DD) da primeira noite do plano. */
  comecouEm: string;
}

export const PLANO_PADRAO = { passoMin: 15, aCadaDias: 3 } as const;

/** Minutos "da noite": horários depois da meia-noite contam como mais tarde. */
function minutosNoite(hhmm: string): number {
  const m = paraMinutos(hhmm);
  return m < 12 * 60 ? m + 1440 : m;
}

export function formatarHora(minutos: number): string {
  const m = ((minutos % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * Hora de deitar alvo para a noite `noite` (AAAA-MM-DD).
 * A cada bloco de `aCadaDias` noites, antecipa `passoMin`, mas só se a pessoa
 * tocou "fui deitar" em pelo menos uma noite do bloco. Nunca passa da meta.
 */
export function horaDeDeitarAlvo(plano: PlanoDeitar, noitesComFuiDeitar: ReadonlySet<string>, noite: string): string {
  const inicio = minutosNoite(plano.inicio);
  const meta = minutosNoite(plano.meta);
  let alvo = inicio;
  const blocosCompletos = Math.floor(diasEntre(plano.comecouEm, noite) / plano.aCadaDias);
  for (let b = 0; b < blocosCompletos && alvo > meta; b++) {
    let foi = false;
    for (let i = 0; i < plano.aCadaDias; i++) {
      if (noitesComFuiDeitar.has(somarDias(plano.comecouEm, b * plano.aCadaDias + i))) foi = true;
    }
    if (foi) alvo = Math.max(meta, alvo - plano.passoMin);
  }
  return formatarHora(alvo);
}

/** Hora de deitar sugerida: 7h30 antes do hábito. */
export function deitarSugerido(horaHabito: string): string {
  return formatarHora(paraMinutos(horaHabito) - 450);
}
