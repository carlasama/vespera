import { desfazerResultado } from '../dados/acoes';
import type { Config, Habito, Registro } from '../dados/db';
import { hora } from '../ui/formato';
import { IconeCheck } from '../ui/Icones';

interface Props {
  habito: Habito;
  registro: Registro;
  config: Config;
  dia: string;
  prepararAgora: () => void;
}

/** O dia já tem registro: confirmação e o caminho para a próxima véspera. */
export function DiaResolvido({ habito, registro, config, dia, prepararAgora }: Props) {
  const fez = registro.resultado === 'fiz';
  return (
    <main className={`tela tela--centro ${fez ? 'tela--momento' : ''}`}>
      <div className="empurra" />
      {fez ? (
        <>
          <div className="selo">
            <IconeCheck tamanho={96} />
          </div>
          <h1 className="titulo titulo--grande">Feito.</h1>
          <p className="sub">{registro.itensFeitos.length > 0 ? 'Preparou ontem, fez hoje. Simples assim.' : 'Contou. Simples assim.'}</p>
        </>
      ) : (
        <>
          <h1 className="titulo">Hoje não deu. Anotado.</h1>
          <p className="sub">Amanhã é outro dia, com outra véspera.</p>
        </>
      )}
      <div className="empurra" />
      <div className="cartao">
        Hoje à noite, às <b>{hora(config.inicioNoite)}</b>: deixar a manhã pronta.
      </div>
      <button type="button" className="botao-contorno" onClick={prepararAgora}>
        Preparar agora
      </button>
      <button type="button" className="link-inline" onClick={() => void desfazerResultado(habito.id, dia)}>
        Toquei sem querer: desfazer
      </button>
    </main>
  );
}
