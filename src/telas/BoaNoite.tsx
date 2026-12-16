import { aceitarPlanoDeitar, recusarPlanoDeitar } from '../dados/acoes';
import type { Config, Habito, Registro } from '../dados/db';
import { formatarHora } from '../regras/deitar';
import { paraMinutos } from '../regras/tema';
import { hora } from '../ui/formato';
import { IconePixel } from '../ui/pixel';
import { Janela } from '../ui/Janela';
import { Fachada } from '../ui/Fachada';
import { LinkConta } from '../ui/LinkConta';

interface Props {
  habito: Habito;
  registro: Registro;
  config: Config;
  dia: string;
  /** Registros do hábito, para o castelo (só em tela larga). */
  registros: Registro[];
}

/** Depois de "fui deitar": boa-noite, e o convite para deitar mais cedo aos poucos. */
export function BoaNoite({ habito, registro, config, dia, registros }: Props) {
  const deitouAs = registro.fuiDeitarEm ? new Date(registro.fuiDeitarEm) : null;
  const meta = formatarHora(paraMinutos(config.horaDeitar) - 45);
  const perguntar = !config.planoDeitar && !config.planoDeitarRecusado;

  return (
    <main className="tela tela--palco tela--boa-noite">
      <div className="palco__foco palco__foco--centro">
        <div className="topo">
          <LinkConta />
        </div>
        <div className="empurra" />
        <IconePixel nome="lua" escala={8} />
        <h1 className="titulo titulo--grande">
          Tudo pronto.
          <br />
          Boa noite.
        </h1>
        <p className="sub suave">
          Amanhã é só seguir o plano: {habito.gatilho} às {hora(habito.horaHabito)}, depois {habito.primeiraAcao}.
        </p>
        {deitouAs && (
          <p className="suave">
            Deitou às {deitouAs.getHours()}h{String(deitouAs.getMinutes()).padStart(2, '0')} · anotado
          </p>
        )}
        <div className="empurra" />
        {perguntar && (
          <Janela rotulo="aos poucos" className="janela--sombra">
            <div className="grupo">
              <p>Quer ir adiantando a hora de deitar, 15 min a cada 3 dias, até {hora(meta)}?</p>
              <button
                type="button"
                className="botao-principal botao-principal--menor"
                onClick={() => void aceitarPlanoDeitar(config.horaDeitar, meta, dia)}
              >
                Sim, aos poucos
              </button>
              <button type="button" className="botao-secundario" onClick={() => void recusarPlanoDeitar()}>
                Agora não
              </button>
            </div>
          </Janela>
        )}
      </div>
      <aside className="palco__contexto" aria-label="Seu castelo">
        <Fachada registros={registros} dia={dia} preparo={1} tamanho="pequena" rotuloHoje="amanhã, pronta" />
      </aside>
    </main>
  );
}
