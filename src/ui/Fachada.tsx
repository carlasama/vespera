import { useId } from 'react';
import { JANELAS_DO_CICLO, montarFachada } from '../regras/fachada';
import { Janela } from './Janela';
import { IconePixel, JanelaDoCastelo } from './pixel';

interface Props {
  registros: { dia: string; resultado?: 'fiz' | 'nao-deu' }[];
  /** O dia que está sendo preparado (noite) ou vivido (momento). */
  dia: string;
  /** Quanto da véspera desse dia está pronto, de 0 a 1. */
  preparo: number;
  tamanho?: 'grande' | 'pequena';
  /** Como a legenda chama a janela do dia (padrão: "esta véspera" na grande, "hoje" na pequena). */
  rotuloHoje?: string;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * O castelo do ciclo: 66 janelas, uma por dia. É o elemento-assinatura do Véspera em tela larga:
 * no computador, mostra ao lado da ação o que no celular ficaria em outra tela.
 */
export function Fachada({ registros, dia, preparo, tamanho = 'grande', rotuloHoje }: Props) {
  const { janelas, diaDoCiclo, acesas, ciclo } = montarFachada(registros, dia);
  const id = useId();
  const acesasTexto = acesas === 0 ? 'o castelo começa agora' : plural(acesas, 'janela acesa', 'janelas acesas');
  const resumo = `Dia ${diaDoCiclo} de ${JANELAS_DO_CICLO}${ciclo > 1 ? ` (ciclo ${ciclo})` : ''} · ${acesasTexto}`;
  const escala = tamanho === 'grande' ? 4 : 3;
  return (
    <section className={`fachada fachada--${tamanho}`} aria-labelledby={id}>
      <Janela rotulo="castelo · 66 noites" className="janela--sombra fachada__janela">
        <p id={id} className="fachada__resumo">
          {resumo}
        </p>
        <div className="fachada__muro" role="img" aria-label={`Castelo do ciclo: ${resumo}. A janela de hoje acende com a véspera.`}>
          {janelas.map((j) => (
            <JanelaDoCastelo key={j.dia} estado={j.estado} preparo={preparo} escala={escala} />
          ))}
        </div>
        <ul className="fachada__legenda" aria-hidden="true">
          <li>
            <JanelaDoCastelo estado="acesa" escala={2} /> fez
          </li>
          <li>
            <JanelaDoCastelo estado="hoje" preparo={0.5} escala={2} /> {rotuloHoje ?? (tamanho === 'grande' ? 'esta véspera' : 'hoje')}
          </li>
          <li>
            <JanelaDoCastelo estado="apagada" escala={2} /> passou, tudo bem
          </li>
        </ul>
      </Janela>
      {tamanho === 'grande' && <IconePixel nome="lua" escala={6} className="fachada__lua" />}
    </section>
  );
}
