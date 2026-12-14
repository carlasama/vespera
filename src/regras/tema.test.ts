import { describe, expect, it } from 'vitest';
import { paraMinutos, temaDoMomento } from './tema';

const as = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2026, 11, 14, h, m);
};

describe('temaDoMomento', () => {
  it('é noite entre o lembrete da véspera e o hábito, atravessando a meia-noite', () => {
    expect(temaDoMomento(as('21:30'), '21:30', '06:00')).toBe('noite');
    expect(temaDoMomento(as('23:59'), '21:30', '06:00')).toBe('noite');
    expect(temaDoMomento(as('00:00'), '21:30', '06:00')).toBe('noite');
    expect(temaDoMomento(as('05:59'), '21:30', '06:00')).toBe('noite');
  });

  it('é dia a partir do horário do hábito até o lembrete da véspera', () => {
    expect(temaDoMomento(as('06:00'), '21:30', '06:00')).toBe('dia');
    expect(temaDoMomento(as('14:00'), '21:30', '06:00')).toBe('dia');
    expect(temaDoMomento(as('21:29'), '21:30', '06:00')).toBe('dia');
  });

  it('funciona quando a noite não atravessa a meia-noite', () => {
    expect(temaDoMomento(as('02:00'), '01:00', '07:00')).toBe('noite');
    expect(temaDoMomento(as('23:00'), '01:00', '07:00')).toBe('dia');
  });

  it('usa o dia quando os dois horários são iguais', () => {
    expect(temaDoMomento(as('06:00'), '06:00', '06:00')).toBe('dia');
  });
});

describe('paraMinutos', () => {
  it('converte HH:MM', () => {
    expect(paraMinutos('06:00')).toBe(360);
    expect(paraMinutos('21:30')).toBe(1290);
  });

  it('recusa horários inválidos', () => {
    expect(() => paraMinutos('24:00')).toThrow();
    expect(() => paraMinutos('6h')).toThrow();
  });
});
