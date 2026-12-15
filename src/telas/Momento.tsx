import { useState } from 'react';
import { registrarFiz, registrarMotivo, registrarNaoDeu } from '../dados/acoes';
import { MOTIVOS, type Habito } from '../dados/db';
import { hora, quando } from '../ui/formato';
import { celebrar } from '../ui/celebrar';

interface Props {
  agora: Date;
  habito: Habito;
  dia: string;
  aoNaoDeu: () => void;
}

/** O momento do hábito: um botão grande "Fiz" e um "Hoje não deu". */
export function Momento({ agora, habito, dia, aoNaoDeu }: Props) {
  return (
    <main className="tela tela--momento tela--centro">
      <p className="topo topo--esquerda">{quando(agora)}</p>
      <div className="plano-do-dia">
        <p className="plano-do-dia__rotulo">
          Seu plano: quando {habito.gatilho} às {hora(habito.horaHabito)},
        </p>
        <h1 className="titulo">Então: {habito.primeiraAcao}.</h1>
      </div>
      <div className="empurra" />
      <button
        type="button"
        className="fiz"
        aria-label={`Fiz: registrar ${habito.nome.toLowerCase()} de hoje`}
        onClick={() => {
          celebrar(true);
          void registrarFiz(habito.id, dia);
        }}
      >
        Fiz
      </button>
      <p className="minima">{habito.versaoMinima}</p>
      <div className="empurra" />
      <button type="button" className="botao-contorno" onClick={() => {
          aoNaoDeu();
          void registrarNaoDeu(habito.id, dia);
        }}>
        Hoje não deu
      </button>
    </main>
  );
}

/** Logo depois de "hoje não deu": registro neutro e motivo opcional, em 1 toque. */
export function NaoDeu({ habito, dia, fechar }: { habito: Habito; dia: string; fechar: () => void }) {
  const [motivo, setMotivo] = useState<string | null>(null);
  return (
    <main className="tela tela--folha">
      <div className="empurra" />
      <section className="folha" aria-labelledby="titulo-nao-deu">
        <span className="folha__alca" aria-hidden="true" />
        <h1 id="titulo-nao-deu" className="titulo">
          Tudo bem. Anotado.
        </h1>
        <p className="sub">Sua sequência continua de pé. Um dia fora não desfaz o caminho.</p>
        <p className="grupo-titulo">
          Quer dizer o que pegou? <span className="suave">(opcional)</span>
        </p>
        <div className="chips">
          {MOTIVOS.map((m) => (
            <button
              key={m}
              type="button"
              className="chip"
              aria-pressed={motivo === m}
              onClick={async () => {
                setMotivo(m);
                await registrarMotivo(habito.id, dia, m);
                fechar();
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <button type="button" className="botao-principal botao-principal--menor" onClick={fechar}>
          Fechar sem dizer
        </button>
        <p className="por-que">Por quê? Perder um dia não atrapalha a formação do hábito.</p>
      </section>
    </main>
  );
}
