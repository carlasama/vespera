import { useId, useState } from 'react';
import { alternarItem, fuiDeitar, mudarHoraDeitar } from '../dados/acoes';
import type { Habito, ItemVespera, Registro } from '../dados/db';
import { hora, quando } from '../ui/formato';
import { IconeCheck } from '../ui/Icones';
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

/** A noite: checklist da véspera, hora de deitar e "fui deitar". */
export function Noite({ agora, habito, itens, registro, dia, horaDeitar, temPlano, primeiraVez }: Props) {
  const feitos = new Set(registro?.itensFeitos ?? []);
  const quantos = itens.filter((i) => feitos.has(i.id)).length;
  const falta = itens.length - quantos;

  return (
    <main className="tela tela--noite">
      <p className="topo">{quando(agora)}</p>
      <h1 className="titulo">{primeiraVez ? 'Sua primeira véspera' : 'Deixa a manhã pronta'}</h1>
      <p className="sub suave">
        {falta === 0 ? 'Tudo pronto.' : `${quantos} de ${itens.length} prontas.${quantos > 0 ? ' Falta pouco.' : ''}`}
      </p>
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
                <span className="item__marca">{marcado && <IconeCheck />}</span>
                {item.texto}
              </button>
            </li>
          );
        })}
      </ul>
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
    <div className="cartao cartao--tracejado">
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
        <>
          Hora de deitar: <b>{hora(horaDeitar)}</b>
          {!temPlano && (
            <button type="button" className="link-inline" onClick={() => setEditando(true)}>
              mudar
            </button>
          )}
        </>
      )}
      <br />
      <span className="suave">
        Amanhã: {habito.gatilho} às {hora(habito.horaHabito)}, depois {habito.primeiraAcao}.
      </span>
    </div>
  );
}
