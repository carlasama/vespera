import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, pedirArmazenamentoPersistente } from './dados/db';
import { dataLocal, diaDaVespera } from './regras/dias';
import { horaDeDeitarAlvo } from './regras/deitar';
import { qualTela, type Tela } from './regras/telas';
import { Comeco } from './telas/Comeco';
import { Noite } from './telas/Noite';
import { BoaNoite } from './telas/BoaNoite';
import { Momento, NaoDeu } from './telas/Momento';
import { DiaResolvido } from './telas/DiaResolvido';
import { Conta } from './telas/Conta';
import { sincronizar } from './dados/sincronizar';
import './App.css';

/** Relógio que atualiza a cada 30 s (a tela certa depende da hora). */
function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(new Date()), 30_000);
    const aoVoltar = () => document.visibilityState === 'visible' && setAgora(new Date());
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);
  return agora;
}

/** A conta abre em #conta, para o botão voltar do celular funcionar. */
function useRota(): string {
  const [rota, setRota] = useState(() => window.location.hash);
  useEffect(() => {
    const mudar = () => setRota(window.location.hash);
    window.addEventListener('hashchange', mudar);
    return () => window.removeEventListener('hashchange', mudar);
  }, []);
  return rota;
}

function fecharConta() {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function App() {
  const agora = useAgora();
  const rota = useRota();
  const [prepararEm, setPrepararEm] = useState<string | null>(null);
  const [naoDeuAberto, setNaoDeuAberto] = useState(false);

  useEffect(() => {
    void pedirArmazenamentoPersistente();
    // Com conta: sincroniza ao abrir, ao voltar para o app e quando a internet volta.
    void sincronizar();
    const aoVoltar = () => document.visibilityState === 'visible' && void sincronizar();
    const aoConectar = () => void sincronizar();
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('online', aoConectar);
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('online', aoConectar);
    };
  }, []);

  const dados = useLiveQuery(async () => {
    const habito = await db.habitos.where('status').equals('ativo').first();
    const config = await db.config.get('eu');
    if (!habito || !config) return { habito: null, config: null, itens: [], registros: [] };
    const itens = (await db.itensVespera.where('habitoId').equals(habito.id).toArray())
      .filter((i) => i.ativo)
      .sort((a, b) => a.ordem - b.ordem);
    const registros = await db.registros.where('habitoId').equals(habito.id).toArray();
    return { habito, config, itens, registros };
  }, []);

  const hoje = dataLocal(agora);
  const habito = dados?.habito ?? null;
  const config = dados?.config ?? null;
  const diaVespera = habito ? diaDaVespera(agora, habito.horaHabito) : hoje;
  const registroHoje = dados?.registros.find((r) => r.dia === hoje);
  const registroVespera = dados?.registros.find((r) => r.dia === diaVespera);

  let tela: Tela | 'comeco' | 'carregando' = 'carregando';
  if (dados) {
    if (!habito || !config) tela = 'comeco';
    else {
      tela = qualTela({
        agora,
        inicioNoite: config.inicioNoite,
        horaHabito: habito.horaHabito,
        hojeResolvido: !!registroHoje?.resultado,
        foiDeitar: !!registroVespera?.fuiDeitarEm,
      });
      // No primeiro dia ainda não houve véspera: o começo leva direto para a noite.
      const primeiroDia = habito.comecouEm === hoje && !registroHoje?.resultado;
      if ((tela === 'momento' && primeiroDia) || (tela === 'dia-resolvido' && prepararEm === hoje)) {
        tela = registroVespera?.fuiDeitarEm ? 'boa-noite' : 'noite';
      }
    }
  }
  if (naoDeuAberto && habito && registroHoje?.resultado === 'nao-deu') tela = 'dia-resolvido';

  const contaAberta = rota === '#conta';

  // Ao trocar de tela, o foco vai para o título (leitores de tela anunciam a mudança).
  const chave = `${tela}-${naoDeuAberto}-${contaAberta}`;
  useEffect(() => {
    const titulo = document.querySelector<HTMLElement>('main h1');
    if (titulo) {
      titulo.tabIndex = -1;
      titulo.focus({ preventScroll: true });
    }
  }, [chave]);

  if (tela === 'carregando') return <main className="tela" aria-busy="true" />;
  if (contaAberta) return <Conta voltar={fecharConta} />;
  if (tela === 'comeco' || !habito || !config || !dados) return <Comeco />;

  const noitesComFuiDeitar = new Set(dados.registros.filter((r) => r.fuiDeitarEm).map((r) => r.dia));
  const horaDeitar = config.planoDeitar ? horaDeDeitarAlvo(config.planoDeitar, noitesComFuiDeitar, diaVespera) : config.horaDeitar;

  switch (tela) {
    case 'noite':
      return (
        <Noite
          agora={agora}
          habito={habito}
          itens={dados.itens}
          registro={registroVespera}
          dia={diaVespera}
          horaDeitar={horaDeitar}
          temPlano={!!config.planoDeitar}
          primeiraVez={habito.comecouEm === hoje && dados.registros.length === 0}
          registros={dados.registros}
        />
      );
    case 'boa-noite':
      return registroVespera ? <BoaNoite habito={habito} registro={registroVespera} config={config} dia={diaVespera} registros={dados.registros} /> : null;
    case 'momento':
      return (
        <Momento
          agora={agora}
          habito={habito}
          dia={hoje}
          aoNaoDeu={() => setNaoDeuAberto(true)}
          registros={dados.registros}
          totalItens={dados.itens.length}
        />
      );
    case 'dia-resolvido':
      if (!registroHoje) return null;
      if (naoDeuAberto && registroHoje.resultado === 'nao-deu') {
        return <NaoDeu habito={habito} dia={hoje} fechar={() => setNaoDeuAberto(false)} registros={dados.registros} />;
      }
      return (
        <DiaResolvido
          habito={habito}
          registro={registroHoje}
          config={config}
          dia={hoje}
          prepararAgora={() => setPrepararEm(hoje)}
          registros={dados.registros}
        />
      );
  }
}
