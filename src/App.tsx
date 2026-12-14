import { useEffect, useState } from 'react';
import { temaDoMomento, type Tema } from './regras/tema';
import './App.css';

// Horários de exemplo até o começo (onboarding) existir, na fase 1.
const INICIO_NOITE = '21:30';
const HORA_HABITO = '06:00';

function useTemaAutomatico(): Tema {
  const [tema, setTema] = useState<Tema>(() => temaDoMomento(new Date(), INICIO_NOITE, HORA_HABITO));
  useEffect(() => {
    const id = window.setInterval(() => {
      setTema(temaDoMomento(new Date(), INICIO_NOITE, HORA_HABITO));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return tema;
}

export function App() {
  const tema = useTemaAutomatico();

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    const cor = tema === 'noite' ? '#0e3b36' : '#eaf4ef';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cor);
  }, [tema]);

  return (
    <main className="inicio">
      <img className="inicio__marca" src="/icons/favicon.svg" alt="" width="72" height="72" />
      <h1 className="inicio__nome">Véspera</h1>
      <p className="inicio__promessa">Prepare hoje. Só faça amanhã.</p>
      <p className="inicio__nota">Em construção. Em breve, o seu primeiro hábito começa aqui.</p>
    </main>
  );
}
