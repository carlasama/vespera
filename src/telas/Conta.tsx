import { useId, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../dados/db';
import {
  apagarConta,
  confirmarCodigo,
  enviarCodigo,
  ErroLogin,
  exportarDados,
  sairDaConta,
  sincronizar,
  useEstadoNuvem,
  type EstadoNuvem,
  type FalhaLogin,
} from '../dados/sincronizar';
import { IconePixel } from '../ui/pixel';
import { Janela } from '../ui/Janela';

const MENSAGENS: Record<FalhaLogin, string> = {
  'sem-internet': 'Sem internet agora. Tente de novo quando conectar.',
  'codigo-invalido': 'Esse código não confere ou já expirou. Confira o e-mail ou peça outro.',
  'muitos-pedidos': 'Muitos pedidos seguidos. Espere um minuto e tente de novo.',
  outra: 'Algo deu errado do nosso lado. Tente de novo daqui a pouco.',
};

const mensagemDe = (e: unknown) => MENSAGENS[e instanceof ErroLogin ? e.motivo : 'outra'];

/** Conta opcional: guardar na nuvem e levar o castelo para outro aparelho. */
export function Conta({ voltar }: { voltar: () => void }) {
  // undefined = carregando; null = sem conta neste aparelho
  const conta = useLiveQuery(async () => (await db.meta.get('conta')) ?? null, []);
  return (
    <main className="tela tela--palco tela--conta">
      <div className="palco__foco">
        <button type="button" className="link-voltar" onClick={voltar}>
          Voltar
        </button>
        {conta === undefined ? null : conta ? (
          <ContaLigada email={conta.email} sincronizadoEm={conta.sincronizadoEm} />
        ) : (
          <Entrar />
        )}
      </div>
      <aside className="conta__privacidade" aria-label="O que fica guardado">
        <Janela rotulo="o que fica guardado" className="janela--sombra">
          <ul className="conta__lista">
            <li>Seu hábito, o plano e o registro de cada dia. Nada de nome, idade ou diagnóstico.</li>
            <li>Num servidor no Brasil. Sem venda de dados e sem rastreadores.</li>
            <li>Você baixa ou apaga tudo quando quiser, aqui mesmo.</li>
          </ul>
        </Janela>
        <p className="por-que">A Véspera ajuda a criar hábitos. Não é tratamento e não substitui acompanhamento profissional.</p>
      </aside>
    </main>
  );
}

function Entrar() {
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email');
  const [email, setEmail] = useState('');
  const [consentiu, setConsentiu] = useState(false);
  const [consentiuEm, setConsentiuEm] = useState('');
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const ids = { email: useId(), consentimento: useId(), codigo: useId(), erro: useId() };
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function pedirCodigo(e?: FormEvent) {
    e?.preventDefault();
    if (!emailValido || !consentiu) return;
    setEnviando(true);
    setErro('');
    setAviso('');
    try {
      await enviarCodigo(email.trim());
      if (etapa === 'email') {
        setConsentiuEm(new Date().toISOString());
        setEtapa('codigo');
      } else setAviso('Mandamos outro código.');
    } catch (falha) {
      setErro(mensagemDe(falha));
    } finally {
      setEnviando(false);
    }
  }

  async function entrar(e: FormEvent) {
    e.preventDefault();
    const limpo = codigo.replace(/\D/g, '');
    if (limpo.length < 6) return;
    setEnviando(true);
    setErro('');
    try {
      await confirmarCodigo(email.trim(), limpo, consentiuEm);
    } catch (falha) {
      setErro(mensagemDe(falha));
      setEnviando(false);
    }
  }

  const erroVisivel = erro && (
    <p id={ids.erro} className="conta__erro" role="alert">
      {erro}
    </p>
  );

  if (etapa === 'codigo') {
    return (
      <form className="conta__form" onSubmit={entrar} noValidate>
        <div className="cabeca">
          <h1 className="titulo">Confira seu e-mail</h1>
          <IconePixel nome="lanterna" escala={3} />
        </div>
        <p className="sub">
          Mandamos um código para <b>{email.trim()}</b>. Ele vale por alguns minutos.
        </p>
        <div className="campo">
          <label htmlFor={ids.codigo}>Código</label>
          <input
            id={ids.codigo}
            className="conta__codigo"
            value={codigo}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            autoFocus
            aria-invalid={!!erro}
            aria-describedby={erro ? ids.erro : undefined}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
          />
        </div>
        {erroVisivel}
        <p className="so-leitor" role="status">
          {aviso}
        </p>
        {aviso && <p className="suave">{aviso}</p>}
        <div className="empurra" />
        <div className="acao-final">
          <button type="submit" className="botao-principal" disabled={codigo.length < 6 || enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
          <div className="conta__links">
            <button type="button" className="link-inline" onClick={() => void pedirCodigo()} disabled={enviando}>
              Mandar outro código
            </button>
            <button
              type="button"
              className="link-inline"
              onClick={() => {
                setEtapa('email');
                setCodigo('');
                setErro('');
              }}
            >
              Trocar e-mail
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <form className="conta__form" onSubmit={pedirCodigo} noValidate>
      <div className="cabeca">
        <h1 className="titulo">Guardar na nuvem</h1>
        <IconePixel nome="torre" escala={3} />
      </div>
      <p className="sub">Com uma conta, seu castelo vai junto quando você trocar de celular. Sem senha: mandamos um código por e-mail.</p>
      <div className="campo">
        <label htmlFor={ids.email}>E-mail</label>
        <input
          id={ids.email}
          type="email"
          value={email}
          autoComplete="email"
          inputMode="email"
          maxLength={120}
          placeholder="voce@exemplo.com"
          aria-invalid={!!erro}
          aria-describedby={erro ? ids.erro : undefined}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <label htmlFor={ids.consentimento} className="consentimento">
        <input id={ids.consentimento} type="checkbox" checked={consentiu} onChange={(e) => setConsentiu(e.target.checked)} />
        <span>
          Tenho 18 anos ou mais e concordo que a Véspera guarde meus registros de hábito num servidor no Brasil, para sincronizar
          entre aparelhos. Posso apagar tudo quando quiser.
        </span>
      </label>
      {erroVisivel}
      <div className="empurra" />
      <div className="acao-final">
        <button type="submit" className="botao-principal" disabled={!emailValido || !consentiu || enviando}>
          {enviando ? 'Enviando…' : 'Enviar código'}
        </button>
      </div>
    </form>
  );
}

function textoDoEstado(e: EstadoNuvem, sincronizadoEm?: string): string {
  switch (e.fase) {
    case 'sincronizando':
      return 'Guardando…';
    case 'offline':
      return 'Sem internet: tudo fica no aparelho e vai para a nuvem quando a conexão voltar.';
    case 'entrar-de-novo':
      return 'Sua sessão expirou. Saia e entre de novo para continuar guardando.';
    case 'erro':
      return 'Não deu para guardar agora. Tudo continua no aparelho; tentamos de novo sozinhos.';
    default: {
      const em = e.fase === 'ok' ? e.em : sincronizadoEm;
      if (!em) return 'Tudo no aparelho. Guardando na nuvem…';
      const d = new Date(em);
      return `Tudo guardado na nuvem · ${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`;
    }
  }
}

function ContaLigada({ email, sincronizadoEm }: { email: string; sincronizadoEm?: string }) {
  const estado = useEstadoNuvem();
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  async function baixar() {
    const arquivo = await exportarDados();
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vespera-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <div className="cabeca">
        <h1 className="titulo">Sua conta</h1>
        <IconePixel nome="torre" escala={3} />
      </div>
      <p className="sub">
        Entrou como <b>{email}</b>.
      </p>
      <Janela rotulo="nuvem">
        <div className="janela__corpo--icone">
          <IconePixel nome="lua" escala={3} />
          <p role="status">{textoDoEstado(estado, sincronizadoEm)}</p>
        </div>
      </Janela>
      {estado.fase === 'erro' && (
        <button type="button" className="botao-contorno" onClick={() => void sincronizar()}>
          Tentar de novo
        </button>
      )}
      <div className="empurra" />
      {!confirmarApagar ? (
        <div className="conta__acoes">
          <button type="button" className="botao-contorno" onClick={() => void baixar()}>
            Baixar meus dados
          </button>
          <button type="button" className="botao-contorno" onClick={() => void sairDaConta()}>
            Sair deste aparelho
          </button>
          <button type="button" className="link-inline" onClick={() => setConfirmarApagar(true)}>
            Apagar conta
          </button>
        </div>
      ) : (
        <Janela rotulo="apagar conta" className="janela--sombra">
          <div className="grupo">
            <p>Isso apaga sua conta e tudo o que está no servidor, na hora. O que está neste aparelho continua aqui.</p>
            {erro && (
              <p className="conta__erro" role="alert">
                {erro}
              </p>
            )}
            <button
              type="button"
              className="botao-contorno botao-perigo"
              disabled={ocupado}
              onClick={async () => {
                setOcupado(true);
                setErro('');
                try {
                  await apagarConta();
                } catch {
                  setErro(navigator.onLine ? MENSAGENS.outra : MENSAGENS['sem-internet']);
                  setOcupado(false);
                }
              }}
            >
              {ocupado ? 'Apagando…' : 'Apagar de vez'}
            </button>
            <button type="button" className="botao-secundario" disabled={ocupado} onClick={() => setConfirmarApagar(false)}>
              Cancelar
            </button>
          </div>
        </Janela>
      )}
    </>
  );
}
