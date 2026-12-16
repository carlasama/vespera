import { useState } from 'react';
import { registrarFiz, registrarMotivo, registrarNaoDeu } from '../dados/acoes';
import { MOTIVOS, type Habito, type Registro } from '../dados/db';
import { hora, quando } from '../ui/formato';
import { IconePixel } from '../ui/pixel';
import { Janela, JanelaBarra, TresPalavras } from '../ui/Janela';
import { celebrar } from '../ui/celebrar';
import { Fachada } from '../ui/Fachada';

interface Props {
  agora: Date;
  habito: Habito;
  dia: string;
  aoNaoDeu: () => void;
  /** Registros do hábito e tamanho do checklist, para a fachada do castelo (só em tela larga). */
  registros: Registro[];
  totalItens: number;
}

/** O momento do hábito: a janela da lua é o "Fiz"; abaixo, "Hoje não deu". */
export function Momento({ agora, habito, dia, aoNaoDeu, registros, totalItens }: Props) {
  const preparados = registros.find((r) => r.dia === dia)?.itensFeitos.length ?? 0;
  return (
    <main className="tela tela--palco tela--momento">
      <div className="momento__plano">
        <p className="etiqueta">{quando(agora)}</p>
        <div className="plano-do-dia">
          <p className="plano-do-dia__rotulo">
            Seu plano: quando {habito.gatilho} às {hora(habito.horaHabito)},
          </p>
          <h1 className="titulo titulo--plano">Então: {habito.primeiraAcao}.</h1>
        </div>
      </div>
      <div className="momento__acao">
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
      </div>
      <aside className="palco__contexto momento__castelo" aria-label="Seu castelo">
        <Fachada registros={registros} dia={dia} preparo={totalItens ? preparados / totalItens : 0} tamanho="pequena" />
      </aside>
    </main>
  );
}

/** Logo depois de "hoje não deu": registro neutro e motivo opcional, em 1 toque. */
export function NaoDeu({
  habito,
  dia,
  fechar,
  registros,
}: {
  habito: Habito;
  dia: string;
  fechar: () => void;
  /** Registros do hábito, para o castelo (só em tela larga): a janela de hoje aparece apagada, as outras seguem. */
  registros: Registro[];
}) {
  const [motivo, setMotivo] = useState<string | null>(null);
  return (
    <main className="tela tela--palco tela--nao-deu">
      <div className="palco__foco">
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
        <div className="acao-final">
          <button type="button" className="botao-contorno" onClick={fechar}>
            Fechar sem dizer
          </button>
          <p className="por-que">Por quê? Perder um dia não atrapalha a formação do hábito.</p>
        </div>
      </div>
      <aside className="palco__contexto" aria-label="Seu castelo">
        <Fachada registros={registros} dia={dia} preparo={0} tamanho="pequena" />
      </aside>
    </main>
  );
}
