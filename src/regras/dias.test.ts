import { describe, expect, it } from 'vitest';
import { dataLocal, diaDaVespera, diasEntre, somarDias } from './dias';

const em = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m);

describe('datas', () => {
  it('formata a data local', () => expect(dataLocal(em(5, 10))).toBe('2026-12-05'));
  it('soma dias virando mês e ano', () => expect(somarDias('2026-12-31', 1)).toBe('2027-01-01'));
  it('conta dias entre datas', () => expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3));
});

describe('diaDaVespera', () => {
  it('à noite prepara o dia seguinte', () => expect(diaDaVespera(em(15, 23), '06:00')).toBe('2026-12-16'));
  it('de madrugada ainda prepara o dia de hoje', () => expect(diaDaVespera(em(16, 1), '06:00')).toBe('2026-12-16'));
  it('depois da hora do hábito já prepara amanhã', () => expect(diaDaVespera(em(16, 14), '06:00')).toBe('2026-12-17'));
});
