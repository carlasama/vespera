import { desfazerResultado } from '../dados/acoes';
import type { Config, Habito, Registro } from '../dados/db';
import { hora } from '../ui/formato';
import { IconePixel } from '../ui/pixel';
import { Janela, TresPalavras } from '../ui/Janela';
import { Fachada } from '../ui/Fachada';
import { LinkConta } from '../ui/LinkConta';

interface Props {
  habito: Habito;
  registro: Registro;
  config: Config;
  dia: string;
  prepararAgora: () => void;
  /** Registros do hábito, para o castelo (só em tela larga). */
  registros: Registro[];
}

/** O dia já tem registro: confirmação e o caminho para a próxima véspera. */
export function DiaResolvido({ habito, registro, config, dia, prepararAgora, registros }: Props) {
  const fez = registro.resultado === 'fiz';
  return (
    <main className={`tela tela--palco tela--resolvido${fez ? ' tela--feito' : ''}`}>
      <div className="palco__foco">
        <div className="topo">
          <LinkConta />
        </div>
        {fez ? (
          <>
            <div className="cascata">
              <Janela rotulo="feito" className="janela--frente">
                <TresPalavras palavras={['conta', 'inteiro', 'é seu']} />
                <IconePixel nome="morcego" escala={6} />
                <h1 className="titulo titulo--grande">Feito.</h1>
              </Janela>
              <Janela rotulo="hoje" className="janela--tras">
                <TresPalavras palavras={['acesa', 'hoje', 'de manhã']} />
                <IconePixel nome="torre" escala={4} />
              </Janela>
              <IconePixel nome="brilho" escala={4} className="brilho brilho--1" />
              <IconePixel nome="brilho" escala={5} className="brilho brilho--2" />
            </div>
            <p className="sub">
              {registro.itensFeitos.length > 0 ? 'Preparou ontem, fez hoje. A janela de hoje acendeu.' : 'Contou. A janela de hoje acendeu.'}
            </p>
          </>
        ) : (
          <>
            <Janela rotulo="tudo bem" className="janela--sombra">
              <div className="janela__corpo--icone">
                <IconePixel nome="gato" escala={5} />
                <TresPalavras palavras={['sem culpa', 'sem sermão', 'amanhã tem outra']} />
              </div>
            </Janela>
            <h1 className="titulo">Hoje não deu. Anotado.</h1>
            <p className="sub suave">Amanhã é outro dia, com outra véspera.</p>
          </>
        )}
        <div className="empurra" />
        <Janela rotulo="hoje à noite">
          <div className="janela__corpo--icone">
            <IconePixel nome="lanterna" escala={3} />
            <p>
              Às <b className="destaque">{hora(config.inicioNoite)}</b>: deixar a manhã pronta.
            </p>
          </div>
        </Janela>
        <div className="acao-final">
          <button type="button" className="botao-contorno" onClick={prepararAgora}>
            Preparar agora
          </button>
          <button type="button" className="link-inline" onClick={() => void desfazerResultado(habito.id, dia)}>
            Toquei sem querer: desfazer
          </button>
        </div>
      </div>
      <aside className="palco__contexto" aria-label="Seu castelo">
        <Fachada registros={registros} dia={dia} preparo={0} tamanho="pequena" />
      </aside>
    </main>
  );
}
