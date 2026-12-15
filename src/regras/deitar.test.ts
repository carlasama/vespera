import { describe, expect, it } from 'vitest';
import { deitarSugerido, horaDeDeitarAlvo, type PlanoDeitar } from './deitar';

const plano: PlanoDeitar = { inicio: '22:45', meta: '22:00', passoMin: 15, aCadaDias: 3, comecouEm: '2026-12-01' };
const noites = (...dias: number[]) => new Set(dias.map((d) => `2026-12-${String(d).padStart(2, '0')}`));

describe('horaDeDeitarAlvo', () => {
  it('começa no horário inicial', () => {
    expect(horaDeDeitarAlvo(plano, noites(1, 2, 3), '2026-12-03')).toBe('22:45');
  });

  it('antecipa 15 min a cada 3 noites com "fui deitar"', () => {
    expect(horaDeDeitarAlvo(plano, noites(1), '2026-12-04')).toBe('22:30');
    expect(horaDeDeitarAlvo(plano, noites(1, 4), '2026-12-07')).toBe('22:15');
  });

  it('espera quando não houve "fui deitar" no bloco', () => {
    expect(horaDeDeitarAlvo(plano, noites(4), '2026-12-04')).toBe('22:45');
    expect(horaDeDeitarAlvo(plano, noites(4), '2026-12-07')).toBe('22:30');
  });

  it('para na meta', () => {
    const todas = noites(...Array.from({ length: 30 }, (_, i) => i + 1));
    expect(horaDeDeitarAlvo(plano, todas, '2026-12-30')).toBe('22:00');
  });

  it('entende horários depois da meia-noite', () => {
    const tarde: PlanoDeitar = { ...plano, inicio: '00:30', meta: '23:30' };
    expect(horaDeDeitarAlvo(tarde, noites(1), '2026-12-04')).toBe('00:15');
    expect(horaDeDeitarAlvo(tarde, noites(1, 4, 7), '2026-12-10')).toBe('23:45');
  });
});

describe('deitarSugerido', () => {
  it('sugere 7h30 antes do hábito', () => {
    expect(deitarSugerido('06:00')).toBe('22:30');
    expect(deitarSugerido('09:00')).toBe('01:30');
  });
});
