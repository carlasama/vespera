import { useId, useState } from 'react';
import { alternarItem, fuiDeitar, mudarHoraDeitar } from '../dados/acoes';
import type { Habito, ItemVespera, Registro } from '../dados/db';
import { hora, quando } from '../ui/formato';
import { IconePixel, Janelinha } from '../ui/pixel';
import { Janela } from '../ui/Janela';
import { celebrar } from '../ui/celebrar';

interface Props {
  agora: Date;
  habito: Habito;
  itens: ItemVespera[];
  registro: Registro | undefined;
  dia: string;
  horaDeitar: string;
  temPlano: boolean;
  primeiraVez: boolean;
}

/** A noite: cada item pronto acende uma janela. Depois, hora de deitar e "fui deitar". */
export function Noite({ agora, habito, itens, registro, dia, horaDeitar, temPlano, primeiraVez }: Props) {
  const feitos = new Set(registro?.itensFeitos ?? []);
  const quantos = itens.filter((i) => feitos.has(i.id)).length;
  const falta = itens.length - quantos;

  return (
    <main className="tela">
      <p className="etiqueta">{quando(agora)}</p>
      <h1 className="titulo titulo--grande">{primeiraVez ? 'Sua primeira véspera' : 'Acenda a véspera'}</h1>
      <p className="sub suave" aria-live="polite">
        {falta === 0 ? 'Tudo pronto.' : 'Cada coisa pronta acende uma janela.'}
      </p>
      <Janela rotulo={`checklist · ${quantos} de ${itens.length}`}>
        <ul className="lista" aria-label="Checklist da véspera">
          {itens.map((item) => {
            const marcado = feitos.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="item"
                  aria-pressed={marcado}
                  onClick={() => {
                    void alternarItem(habito.id, dia, item.id);
                    if (!marcado && falta === 1) celebrar(false);
                  }}
                >
                  <Janelinha acesa={marcado} />
                  {item.texto}
                </button>
              </li>
            );
          })}
        </ul>
      </Janela>
      <HoraDeDeitar horaDeitar={horaDeitar} temPlano={temPlano} habito={habito} />
      <div className="empurra" />
      <button type="button" className="botao-principal" onClick={() => void fuiDeitar(habito.id, dia)}>
        Fui deitar
      </button>
      <p className="por-que">Por quê? Decidir hoje tira a decisão de amanhã.</p>
    </main>
  );
}

function HoraDeDeitar({ horaDeitar, temPlano, habito }: { horaDeitar: string; temPlano: boolean; habito: Habito }) {
  const [editando, setEditando] = useState(false);
  const id = useId();
  return (
    <Janela rotulo="deitar">
      <div className="janela__corpo--icone">
        <IconePixel nome="lanterna" escala={4} />
        <div>
          {editando && !temPlano ? (
            <label htmlFor={id} className="campo-hora">
              Hora de deitar
              <input
                id={id}
                type="time"
                autoFocus
                defaultValue={horaDeitar}
                onBlur={(e) => {
                  if (e.target.value) void mudarHoraDeitar(e.target.value);
                  setEditando(false);
                }}
              />
            </label>
          ) : (
            <p className="deitar__hora">
              Hora de deitar: <b className="destaque">{hora(horaDeitar)}</b>
              {!temPlano && (
                <button type="button" className="link-inline" onClick={() => setEditando(true)}>
                  mudar
                </button>
              )}
            </p>
          )}
          <p className="suave">
            Amanhã: {habito.gatilho} às {hora(habito.horaHabito)}, depois {habito.primeiraAcao}.
          </p>
        </div>
      </div>
    </Janela>
  );
}
