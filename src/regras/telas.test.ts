import { describe, expect, it } from 'vitest';
import { qualTela } from './telas';

const base = { inicioNoite: '21:30', horaHabito: '06:00', hojeResolvido: false, foiDeitar: false };
const as = (h: number, m = 0) => new Date(2026, 11, 16, h, m);

describe('qualTela', () => {
  it('mostra o momento a partir de 1h antes do hábito', () => {
    expect(qualTela({ ...base, agora: as(4, 59) })).toBe('noite');
    expect(qualTela({ ...base, agora: as(5, 0) })).toBe('momento');
    expect(qualTela({ ...base, agora: as(15, 0) })).toBe('momento');
  });

  it('mostra o dia resolvido depois do registro', () => {
    expect(qualTela({ ...base, agora: as(7), hojeResolvido: true })).toBe('dia-resolvido');
  });

  it('mostra a noite a partir do lembrete da véspera, até de madrugada', () => {
    expect(qualTela({ ...base, agora: as(21, 30) })).toBe('noite');
    expect(qualTela({ ...base, agora: as(2) })).toBe('noite');
  });

  it('depois de "fui deitar", mostra a boa-noite', () => {
    expect(qualTela({ ...base, agora: as(23), foiDeitar: true })).toBe('boa-noite');
  });

  it('funciona com hábito logo depois da meia-noite', () => {
    expect(qualTela({ ...base, horaHabito: '00:30', inicioNoite: '20:00', agora: as(23, 45) })).toBe('momento');
  });
});
