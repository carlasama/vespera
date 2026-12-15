/** Hábitos sugeridos no começo, com ideias para o plano e para a véspera. */
export interface ModeloHabito {
  id: string;
  nome: string;
  versaoMinima: string;
  gatilho: string;
  horaHabito: string;
  acoes: string[];
  vespera: string[];
}

export const CATALOGO: ModeloHabito[] = [
  {
    id: 'treinar',
    nome: 'Treinar de manhã',
    versaoMinima: 'Só chegar na academia já conta.',
    gatilho: 'o alarme tocar',
    horaHabito: '06:00',
    acoes: ['calço o tênis', 'visto a roupa de treino', 'pego a mochila', 'saio pela porta'],
    vespera: [
      'Roupa de treino separada',
      'Tênis na porta',
      'Garrafa cheia',
      'Cabelo resolvido (prendedor na bolsa)',
      'Treino de amanhã escolhido',
      'Fone carregando',
      'Chave e carteira juntas',
    ],
  },
  {
    id: 'caminhar',
    nome: 'Caminhar antes do trabalho',
    versaoMinima: 'Só pisar na calçada já conta.',
    gatilho: 'o alarme tocar',
    horaHabito: '06:30',
    acoes: ['calço o tênis', 'visto a roupa', 'abro a porta de casa'],
    vespera: ['Roupa separada', 'Tênis na porta', 'Fone carregando', 'Garrafa cheia', 'Chave junto do tênis'],
  },
  {
    id: 'estudar',
    nome: 'Estudar 20 minutos',
    versaoMinima: 'Só abrir o material já conta.',
    gatilho: 'terminar o café',
    horaHabito: '07:30',
    acoes: ['abro o caderno', 'sento na mesa', 'ligo o timer de 20 min'],
    vespera: ['Material aberto na página certa', 'Mesa livre', 'Celular longe da mesa', 'Assunto de amanhã escolhido'],
  },
  {
    id: 'trabalho',
    nome: 'Começar o trabalho sem enrolar',
    versaoMinima: 'Só abrir a primeira tarefa já conta.',
    gatilho: 'sentar na mesa',
    horaHabito: '09:00',
    acoes: ['abro a primeira tarefa', 'fecho as abas extras', 'ligo o timer de 25 min'],
    vespera: ['Primeira tarefa de amanhã escolhida', 'Abas fechadas', 'Mesa arrumada', 'Garrafa cheia'],
  },
];

export const MAX_ITENS_VESPERA = 5;

export function modeloPersonalizado(nome: string): ModeloHabito {
  return {
    id: 'personalizado',
    nome,
    versaoMinima: 'Começar já conta.',
    gatilho: 'acordar',
    horaHabito: '07:00',
    acoes: [],
    vespera: [],
  };
}
