import { useState } from 'react';
import { registrarFiz, registrarMotivo, registrarNaoDeu } from '../dados/acoes';
import { MOTIVOS, type Habito } from '../dados/db';
import { hora, quando } from '../ui/formato';
import { IconePixel } from '../ui/pixel';
import { Janela, JanelaBarra, TresPalavras } from '../ui/Janela';
import { celebrar } from '../ui/celebrar';

interface Props {
  agora: Date;
  habito: Habito;
  dia: string;
  aoNaoDeu: () => void;
}

/** O momento do hábito: a janela da lua é o "Fiz"; abaixo, "Hoje não deu". */
export function Momento({ agora, habito, dia, aoNaoDeu }: Props) {
  return (
    <main className="tela">
      <p className="etiqueta">{quando(agora)}</p>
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
        <JanelaBarra rotulo="um toque" />
        <span className="fiz__corpo">
          <TresPalavras palavras={['só chegar', 'já conta', 'sem pressa']} />
          <IconePixel nome="lua" escala={7} />
          <span className="fiz__palavra">Fiz</span>
        </span>
      </button>
      <p className="minima">{habito.versaoMinima}</p>
      <div className="empurra" />
      <button
        type="button"
        className="botao-contorno"
        onClick={() => {
          aoNaoDeu();
          void registrarNaoDeu(habito.id, dia);
        }}
      >
        Hoje não deu
      </button>
    </main>
  );
}

/** Logo depois de "hoje não deu": registro neutro e motivo opcional, em 1 toque. */
export function NaoDeu({ habito, dia, fechar }: { habito: Habito; dia: string; fechar: () => void }) {
  const [motivo, setMotivo] = useState<string | null>(null);
  return (
    <main className="tela">
      <Janela rotulo="tudo bem" className="janela--sombra">
        <div className="janela__corpo--icone">
          <IconePixel nome="gato" escala={5} />
          <TresPalavras palavras={['sem culpa', 'sem sermão', 'amanhã tem outra']} />
        </div>
      </Janela>
      <h1 className="titulo">Tudo bem. Anotado.</h1>
      <p className="sub suave">A janela de hoje fica apagada. As outras continuam acesas: um dia fora não desfaz o caminho.</p>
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
      <div className="empurra" />
      <button type="button" className="botao-contorno" onClick={fechar}>
        Fechar sem dizer
      </button>
      <p className="por-que">Por quê? Perder um dia não atrapalha a formação do hábito.</p>
    </main>
  );
}
