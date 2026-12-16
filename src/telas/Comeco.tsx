import { useId, useState } from 'react';
import { criarHabito } from '../dados/acoes';
import { CATALOGO, MAX_ITENS_VESPERA, modeloPersonalizado, type ModeloHabito } from '../regras/catalogo';
import { IconeCheck, IconeMais } from '../ui/Icones';
import { hora } from '../ui/formato';
import { Janela } from '../ui/Janela';
import { IconePixel, JanelaDoCastelo, type NomeIcone } from '../ui/pixel';
import { LinkConta } from '../ui/LinkConta';

/** O começo: 3 telas, uma decisão em cada. */
export function Comeco() {
  const [passo, setPasso] = useState<1 | 2 | 3>(1);
  const [modelo, setModelo] = useState<ModeloHabito | null>(null);
  const [gatilho, setGatilho] = useState('');
  const [horaHabito, setHoraHabito] = useState('06:00');
  const [acao, setAcao] = useState('');
  const [itens, setItens] = useState<string[]>([]);

  function escolher(m: ModeloHabito) {
    setModelo(m);
    setGatilho(m.gatilho);
    setHoraHabito(m.horaHabito);
    setAcao(m.acoes[0] ?? '');
    setItens(m.vespera.slice(0, 3));
  }

  return (
    <main className="tela tela--palco tela--comeco">
      <div className="palco__foco">
        <Passos atual={passo} />
        {passo === 1 && <PassoHabito modelo={modelo} escolher={escolher} seguir={() => setPasso(2)} />}
        {passo === 2 && modelo && (
          <PassoPlano
            modelo={modelo}
            gatilho={gatilho}
            setGatilho={setGatilho}
            horaHabito={horaHabito}
            setHoraHabito={setHoraHabito}
            acao={acao}
            setAcao={setAcao}
            voltar={() => setPasso(1)}
            seguir={() => setPasso(3)}
          />
        )}
        {passo === 3 && modelo && (
          <PassoVespera
            sugestoes={modelo.vespera}
            itens={itens}
            setItens={setItens}
            voltar={() => setPasso(2)}
            concluir={() =>
              criarHabito({
                nome: modelo.nome,
                versaoMinima: modelo.versaoMinima,
                gatilho: gatilho.trim(),
                horaHabito,
                primeiraAcao: acao.trim(),
                itensVespera: itens,
              })
            }
          />
        )}
      </div>
      <aside className="palco__contexto" aria-label="Seu plano até aqui">
        <PlanoRascunho passo={passo} modelo={modelo} gatilho={gatilho} horaHabito={horaHabito} acao={acao} itens={itens} />
      </aside>
    </main>
  );
}

/**
 * No computador, o plano vai se montando ao lado de cada passo: a pessoa vê a frase inteira
 * se formar, sem precisar lembrar do passo anterior (menos coisa pra segurar na cabeça).
 */
function PlanoRascunho({
  passo,
  modelo,
  gatilho,
  horaHabito,
  acao,
  itens,
}: {
  passo: number;
  modelo: ModeloHabito | null;
  gatilho: string;
  horaHabito: string;
  acao: string;
  itens: string[];
}) {
  const vazio = <span className="suave">a escolher</span>;
  const linha = (n: number) => `rascunho__linha${n === passo ? ' rascunho__linha--atual' : ''}`;
  return (
    <div className="rascunho">
      <Janela rotulo="seu plano · rascunho" className="janela--sombra">
        <dl className="rascunho__lista">
          <div className={linha(1)}>
            <dt>Hábito</dt>
            <dd>{modelo ? modelo.nome : vazio}</dd>
          </div>
          <div className={linha(2)}>
            <dt>Se-então</dt>
            <dd>
              {passo >= 2 && gatilho.trim() && acao.trim()
                ? `Quando ${gatilho.trim()} às ${hora(horaHabito)}, então ${acao.trim()}.`
                : vazio}
            </dd>
          </div>
          <div className={linha(3)}>
            <dt>Na véspera</dt>
            <dd>
              {passo >= 3 && itens.length > 0 ? (
                <ul className="rascunho__itens">
                  {itens.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              ) : (
                vazio
              )}
            </dd>
          </div>
        </dl>
      </Janela>
      <div className="rascunho__castelo">
        <JanelaDoCastelo estado="hoje" preparo={passo / 3} escala={4} />
        <p className="suave">A primeira das 66 janelas do seu castelo acende quando o plano virar ação.</p>
      </div>
      <IconePixel nome="brilho" escala={5} className="rascunho__brilho" />
    </div>
  );
}

function Passos({ atual }: { atual: number }) {
  return (
    <div className="passos" role="img" aria-label={`Passo ${atual} de 3`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= atual ? 'passos__feito' : undefined} />
      ))}
    </div>
  );
}

function Cabeca({ titulo, icone }: { titulo: string; icone: NomeIcone }) {
  return (
    <div className="cabeca">
      <h1 className="titulo">{titulo}</h1>
      <IconePixel nome={icone} escala={3} />
    </div>
  );
}

function Voltar({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="link-voltar" onClick={onClick}>
      Voltar
    </button>
  );
}

function PassoHabito({ modelo, escolher, seguir }: { modelo: ModeloHabito | null; escolher: (m: ModeloHabito) => void; seguir: () => void }) {
  const [escrevendo, setEscrevendo] = useState(false);
  const [proprio, setProprio] = useState('');
  const idProprio = useId();
  const personalizado = modelo?.id === 'personalizado';

  return (
    <>
      <Cabeca titulo="Qual hábito vem primeiro?" icone="torre" />
      <p className="sub">Um de cada vez. Menos coisa pra segurar na cabeça.</p>
      <div className="lista">
        {CATALOGO.map((m) => (
          <button
            key={m.id}
            type="button"
            className="opcao"
            aria-pressed={modelo?.id === m.id}
            onClick={() => {
              setEscrevendo(false);
              escolher(m);
            }}
          >
            <span className="opcao__marca">{modelo?.id === m.id && <IconeCheck />}</span>
            {m.nome}
          </button>
        ))}
        {!escrevendo ? (
          <button type="button" className="opcao opcao--tracejada" onClick={() => setEscrevendo(true)}>
            <IconeMais />
            Escrever o meu
          </button>
        ) : (
          <div className="campo">
            <label htmlFor={idProprio}>Seu hábito</label>
            <input
              id={idProprio}
              autoFocus
              value={proprio}
              maxLength={60}
              placeholder="Ex.: Tomar o remédio no café"
              onChange={(e) => {
                setProprio(e.target.value);
                if (e.target.value.trim()) escolher(modeloPersonalizado(e.target.value.trim()));
              }}
            />
          </div>
        )}
      </div>
      {modelo && (
        <div className="cartao">
          <b>Versão mínima:</b> {personalizado ? 'começar já conta.' : modelo.versaoMinima.replace(/^./, (c) => c.toLowerCase())}
          <br />
          <span className="suave">Dia ruim também conta.</span>
        </div>
      )}
      <LinkConta texto="Já usa a Véspera em outro aparelho? Entrar" />
      <div className="empurra" />
      <div className="acao-final">
        <button type="button" className="botao-principal" disabled={!modelo} onClick={seguir}>
          Continuar
        </button>
      </div>
    </>
  );
}

interface PropsPlano {
  modelo: ModeloHabito;
  gatilho: string;
  setGatilho: (v: string) => void;
  horaHabito: string;
  setHoraHabito: (v: string) => void;
  acao: string;
  setAcao: (v: string) => void;
  voltar: () => void;
  seguir: () => void;
}

function PassoPlano({ modelo, gatilho, setGatilho, horaHabito, setHoraHabito, acao, setAcao, voltar, seguir }: PropsPlano) {
  const ids = { gatilho: useId(), hora: useId(), acao: useId() };
  const pronto = gatilho.trim() && acao.trim() && horaHabito;
  return (
    <>
      <Voltar onClick={voltar} />
      <Cabeca titulo="Monte seu plano" icone="lua" />
      <p className="sub">Decidir antes o “quando” e o “o quê” ajuda a começar sem pensar.</p>
      <div className="plano">
        <label htmlFor={ids.gatilho} className="plano__rotulo">
          Quando…
        </label>
        <input id={ids.gatilho} className="plano__campo" value={gatilho} maxLength={60} onChange={(e) => setGatilho(e.target.value)} />
        <label htmlFor={ids.hora} className="plano__hora">
          às
          <input id={ids.hora} type="time" value={horaHabito} required onChange={(e) => setHoraHabito(e.target.value)} />
        </label>
        <label htmlFor={ids.acao} className="plano__rotulo">
          então eu…
        </label>
        <input
          id={ids.acao}
          className="plano__campo plano__campo--acao"
          value={acao}
          maxLength={60}
          onChange={(e) => setAcao(e.target.value)}
        />
      </div>
      {modelo.acoes.length > 0 && (
        <div className="grupo">
          <p className="suave">Primeira ação bem pequena. Ideias:</p>
          <div className="chips">
            {modelo.acoes.map((a) => (
              <button key={a} type="button" className="chip" aria-pressed={acao === a} onClick={() => setAcao(a)}>
                {a}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="empurra" />
      <div className="acao-final">
        <button type="button" className="botao-principal" disabled={!pronto} onClick={seguir}>
          Esse é o plano
        </button>
        <p className="por-que">Por quê? Planos “se-então” ligam a ação a um sinal do dia.</p>
      </div>
    </>
  );
}

interface PropsVespera {
  sugestoes: string[];
  itens: string[];
  setItens: (v: string[]) => void;
  voltar: () => void;
  concluir: () => Promise<void>;
}

function PassoVespera({ sugestoes, itens, setItens, voltar, concluir }: PropsVespera) {
  const [novo, setNovo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const idNovo = useId();
  const cheio = itens.length >= MAX_ITENS_VESPERA;
  const opcoes = [...sugestoes, ...itens.filter((i) => !sugestoes.includes(i))];

  function alternar(t: string) {
    if (itens.includes(t)) setItens(itens.filter((i) => i !== t));
    else if (!cheio) setItens([...itens, t]);
  }

  function adicionar() {
    const t = novo.trim();
    if (t && !itens.includes(t) && !cheio) setItens([...itens, t]);
    setNovo('');
  }

  return (
    <>
      <Voltar onClick={voltar} />
      <Cabeca titulo="O que dá pra deixar pronto hoje?" icone="lanterna" />
      <p className="sub">Cada coisa aqui é uma decisão a menos amanhã. Até {MAX_ITENS_VESPERA} itens.</p>
      <div className="chips">
        {opcoes.map((t) => {
          const marcado = itens.includes(t);
          return (
            <button key={t} type="button" className="chip" aria-pressed={marcado} disabled={!marcado && cheio} onClick={() => alternar(t)}>
              {marcado && (
                <span className="chip__marca">
                  <IconeCheck tamanho={16} />
                </span>
              )}
              {t}
            </button>
          );
        })}
      </div>
      <form
        className="adicionar"
        onSubmit={(e) => {
          e.preventDefault();
          adicionar();
        }}
      >
        <label htmlFor={idNovo} className="so-leitor">
          Outro item
        </label>
        <input id={idNovo} value={novo} maxLength={50} placeholder="Outro item" disabled={cheio} onChange={(e) => setNovo(e.target.value)} />
        <button type="submit" className="chip" disabled={cheio || !novo.trim()}>
          Adicionar
        </button>
      </form>
      <div className="cartao">
        Lembrete da véspera às <b>21h30</b>.<br />
        <span className="suave">Dá pra mudar depois.</span>
      </div>
      <div className="empurra" />
      <div className="acao-final">
        <button
          type="button"
          className="botao-principal"
          disabled={itens.length === 0 || salvando}
          onClick={async () => {
            setSalvando(true);
            await concluir();
          }}
        >
          Começar hoje à noite
        </button>
      </div>
    </>
  );
}
