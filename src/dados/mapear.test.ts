import { describe, expect, it } from 'vitest';
import type { Config, Habito, ItemVespera, Registro } from './db';
import {
  habitoDoServidor,
  habitoParaServidor,
  itemDoServidor,
  itemParaServidor,
  perfilDoServidor,
  perfilParaServidor,
  registroDoServidor,
  registroParaServidor,
  remotoEhMaisNovo,
} from './mapear';

const t = '2026-12-15T21:40:00.000Z';

describe('mapear entre aparelho e servidor', () => {
  it('o hábito vai e volta igual', () => {
    const h: Habito = {
      id: 'a1b2',
      nome: 'Treinar de manhã',
      versaoMinima: 'Só chegar na academia já conta.',
      gatilho: 'o alarme tocar',
      horaHabito: '06:00',
      primeiraAcao: 'calço o tênis',
      status: 'ativo',
      comecouEm: '2026-12-15',
      atualizadoEm: t,
    };
    expect(habitoDoServidor(habitoParaServidor(h))).toEqual(h);
  });

  it('o item da véspera vai e volta igual', () => {
    const i: ItemVespera = { id: 'i1', habitoId: 'a1b2', texto: 'Tênis na porta', ordem: 2, ativo: true, atualizadoEm: t };
    expect(itemDoServidor(itemParaServidor(i))).toEqual(i);
  });

  it('o registro vai e volta igual, com e sem campos opcionais', () => {
    const vazio: Registro = { id: 'a1b2:2026-12-16', habitoId: 'a1b2', dia: '2026-12-16', itensFeitos: [], atualizadoEm: t };
    expect(registroDoServidor(registroParaServidor(vazio))).toEqual(vazio);
    const cheio: Registro = {
      ...vazio,
      itensFeitos: ['i1', 'i2'],
      fuiDeitarEm: t,
      resultado: 'nao-deu',
      motivo: 'Dormi mal',
      registradoEm: t,
    };
    expect(registroDoServidor(registroParaServidor(cheio))).toEqual(cheio);
  });

  it('a configuração vira o perfil, com a data do consentimento', () => {
    const c: Config = { id: 'eu', inicioNoite: '21:30', horaDeitar: '22:30', criadoEm: t, atualizadoEm: t };
    const linha = perfilParaServidor(c, t);
    expect(linha.consented_at).toBe(t);
    expect(linha.bedtime_plan).toBeNull();
    expect(perfilDoServidor(linha)).toEqual(c);
  });

  it('aceita as datas no formato do Postgres', () => {
    const l = registroParaServidor({ id: 'x', habitoId: 'h', dia: '2026-12-16', itensFeitos: [], atualizadoEm: t });
    const r = registroDoServidor({ ...l, updated_at: '2026-12-15T21:40:00+00:00', went_to_bed_at: '2026-12-15T21:40:00.123456+00:00' });
    expect(r.atualizadoEm).toBe(t);
    expect(r.fuiDeitarEm).toBe('2026-12-15T21:40:00.123Z');
  });

  it('a mudança mais recente vence, comparando instantes e não texto', () => {
    expect(remotoEhMaisNovo('2026-12-15T21:41:00+00:00', t)).toBe(true);
    expect(remotoEhMaisNovo('2026-12-15T21:40:00+00:00', t)).toBe(false);
    expect(remotoEhMaisNovo('2026-12-15T21:39:00+00:00', t)).toBe(false);
    expect(remotoEhMaisNovo(t, undefined)).toBe(true);
  });
});
