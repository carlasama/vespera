import { describe, expect, it } from 'vitest';
import { JANELAS_DO_CICLO, montarFachada } from './fachada';

describe('montarFachada', () => {
  it('sem registros, o dia atual é a primeira janela e o resto está por vir', () => {
    const f = montarFachada([], '2026-12-16');
    expect(f.janelas).toHaveLength(JANELAS_DO_CICLO);
    expect(f.janelas[0]).toEqual({ dia: '2026-12-16', estado: 'hoje' });
    expect(f.janelas.slice(1).every((j) => j.estado === 'futura')).toBe(true);
    expect(f.diaDoCiclo).toBe(1);
    expect(f.acesas).toBe(0);
  });

  it('acende os dias com "fiz" e deixa apagados os que passaram sem', () => {
    const f = montarFachada(
      [{ dia: '2026-12-16', resultado: 'fiz' }, { dia: '2026-12-17', resultado: 'nao-deu' }, { dia: '2026-12-19' }],
      '2026-12-19',
    );
    expect(f.janelas.slice(0, 5).map((j) => j.estado)).toEqual(['acesa', 'apagada', 'apagada', 'hoje', 'futura']);
    expect(f.diaDoCiclo).toBe(4);
    expect(f.acesas).toBe(1);
  });

  it('o dia atual já feito aparece aceso', () => {
    const f = montarFachada([{ dia: '2026-12-16', resultado: 'fiz' }], '2026-12-16');
    expect(f.janelas[0]!.estado).toBe('acesa');
  });

  it('depois de "hoje não deu", a janela de hoje fica apagada (como o texto da tela promete)', () => {
    const f = montarFachada([{ dia: '2026-12-16', resultado: 'nao-deu' }], '2026-12-16');
    expect(f.janelas[0]!.estado).toBe('apagada');
  });

  it('depois de 66 dias, começa um novo ciclo', () => {
    const f = montarFachada([{ dia: '2026-01-01', resultado: 'fiz' }], '2026-03-08'); // 66 dias depois
    expect(f.ciclo).toBe(2);
    expect(f.diaDoCiclo).toBe(1);
    expect(f.janelas[0]!.estado).toBe('hoje');
  });
});
