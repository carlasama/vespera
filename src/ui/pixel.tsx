/**
 * Ícones em pixel da marca: miolo claro, linha escura e contorno lilás grosso.
 * Cada ícone é um mapa de caracteres: w = miolo, k = detalhe escuro, a = âmbar (luz), . = vazio.
 * O contorno é calculado a partir do desenho, então mudar o mapa basta.
 */

const COR = {
  fundo: '#08091A',
  linha: '#7C86E8',
  linhaFraca: '#2E3266',
  apagada: '#2B2850',
  miolo: '#EEF1FA',
  ambar: '#F2A93B',
} as const;

const MAPAS = {
  lanterna: [
    '....wwww....',
    '...ww..ww...',
    '.wwwwwwwwww.',
    '..wwwwwwww..',
    '..wkkkkkkw..',
    '..wkkaakkw..',
    '..wkaaaakw..',
    '..wkawaakw..',
    '..wkawwakw..',
    '..wkaaaakw..',
    '..wwwwwwww..',
    '.wwwwwwwwww.',
  ],
  torre: [
    '.....w.....',
    '....www....',
    '...wwwww...',
    '..wwwwwww..',
    '.wwwwwwwww.',
    '.wkwkwkwkw.',
    'ww.ww.ww.ww',
    'wwwwwwwwwww',
    '.wwwwwwwww.',
    '.wwwwwwwww.',
    '.wwwkkkwww.',
    '.wwkaaakww.',
    '.wwkaaakww.',
    '.wwkaaakww.',
    '.wwkkkkkww.',
    '.wwwwwwwww.',
    '.wwwwwwwww.',
    '.wkwwwwwkw.',
    '.wwwwkwwww.',
    'wwwwwwwwwww',
  ],
  morcego: [
    'w...............w',
    'ww.....w.w.....ww',
    'www....www....www',
    'wwww..wwwww..wwww',
    'wwwwwwwawawwwwwww',
    'wwwwwwwwwwwwwwwww',
    '.wwwwwwwkwwwwwww.',
    '..ww.wwwwwww.ww..',
    '...w..w.w.w..w...',
  ],
  gato: [
    '.w.......w....',
    '.ww.....ww....',
    '.wwwwwwwww....',
    '.wwawwwwaw....',
    '.wwwwkwwww....',
    '..wwkwkwww....',
    '..wwwwwwww..w.',
    '.wwwwwwwwww.ww',
    '.wwwwwwwwwww.w',
    '.wwwwwwwwwwwww',
    '.wwkwwwwkwwww.',
    '.wwwwwwwwwww..',
  ],
  lua: luaCrescente(7),
  brilho: ['....w....', '....w....', '...www...', 'wwwwawwww', '...www...', '....w....', '....w....'],
} satisfies Record<string, string[]>;

export type NomeIcone = keyof typeof MAPAS;

function luaCrescente(r: number): string[] {
  const n = 2 * r + 1;
  const linhas: string[][] = [];
  for (let y = 0; y < n; y++) {
    const l: string[] = [];
    for (let x = 0; x < n; x++) {
      const dentro = (x - r) ** 2 + (y - r) ** 2 <= r * r + r * 0.5;
      const corte = (x - r - 3.2) ** 2 + (y - r + 2) ** 2 <= (r * 0.82) ** 2;
      l.push(dentro && !corte ? 'w' : '.');
    }
    linhas.push(l);
  }
  for (const [x, y] of [
    [3, 7],
    [4, 10],
    [5, 9],
  ] as const) {
    linhas[y]![x] = 'k';
  }
  return linhas.map((l) => l.join(''));
}

interface Desenho {
  largura: number;
  altura: number;
  caminhos: { cor: string; d: string }[];
}

const cache = new Map<NomeIcone, Desenho>();

/** Converte o mapa em caminhos SVG, com linha escura (1) e contorno lilás (2). */
export function desenhar(nome: NomeIcone): Desenho {
  const pronto = cache.get(nome);
  if (pronto) return pronto;
  const mapa = MAPAS[nome];
  const h0 = mapa.length;
  const w0 = Math.max(...mapa.map((l) => l.length));
  const halo = 2;
  const p = 1 + halo;
  const largura = w0 + 2 * p;
  const altura = h0 + 2 * p;
  const cheio = (x: number, y: number) => {
    const c = mapa[y - p]?.[x - p];
    return c !== undefined && c !== '.';
  };
  const porCor = new Map<string, string[]>();
  const pinta = (cor: string, x: number, y: number) => {
    const lista = porCor.get(cor) ?? [];
    lista.push(`M${x} ${y}h1v1h-1z`);
    porCor.set(cor, lista);
  };
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if (cheio(x, y)) {
        const c = mapa[y - p]![x - p];
        pinta(c === 'k' ? COR.fundo : c === 'a' ? COR.ambar : COR.miolo, x, y);
        continue;
      }
      let d = Infinity;
      for (let dy = -p; dy <= p; dy++) {
        for (let dx = -p; dx <= p; dx++) if (cheio(x + dx, y + dy)) d = Math.min(d, Math.hypot(dx, dy));
      }
      if (d <= 1.5) pinta(COR.fundo, x, y);
      else if (d <= p + 0.6) pinta(COR.linha, x, y);
    }
  }
  const desenho = { largura, altura, caminhos: [...porCor].map(([cor, partes]) => ({ cor, d: partes.join('') })) };
  cache.set(nome, desenho);
  return desenho;
}

/** Ícone decorativo em pixel. `escala` = tamanho de cada pixel, em px CSS. */
export function IconePixel({ nome, escala = 5, className }: { nome: NomeIcone; escala?: number; className?: string }) {
  const { largura, altura, caminhos } = desenhar(nome);
  return (
    <svg
      className={`icone-pixel ${className ?? ''}`}
      width={largura * escala}
      height={altura * escala}
      viewBox={`0 0 ${largura} ${altura}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {caminhos.map((c) => (
        <path key={c.cor} fill={c.cor} d={c.d} />
      ))}
    </svg>
  );
}

/** Janelinha do castelo: acesa (âmbar, com ✓) ou apagada (só o contorno). */
export function Janelinha({ acesa, escala = 3 }: { acesa: boolean; escala?: number }) {
  return (
    <svg className="janelinha" width={8 * escala} height={10 * escala} viewBox="0 0 8 10" shapeRendering="crispEdges" aria-hidden="true">
      <path fill={acesa ? COR.ambar : COR.linha} d="M2 0h4v1h1v1h1v8h-8v-8h1v-1h1z" />
      <path fill={acesa ? COR.ambar : COR.fundo} d="M2 1h4v1h1v7h-6v-7h1z" />
      {acesa && <path fill={COR.fundo} d="M2 5h1v1h1v-1h1v-1h1v-1h1v1h-1v1h-1v1h-1v1h-1v-1h-1z" />}
    </svg>
  );
}

/**
 * Janela do castelo (fachada do ciclo). Mesma silhueta da Janelinha, com quatro estados:
 * acesa (âmbar com ✓), hoje (contorno âmbar; o preparo da véspera "enche" a janela de baixo para cima),
 * apagada (dia que passou, cheia de sombra) e futura (só um contorno fraco).
 */
export function JanelaDoCastelo({
  estado,
  preparo = 0,
  escala = 4,
}: {
  estado: 'acesa' | 'apagada' | 'hoje' | 'futura';
  preparo?: number;
  escala?: number;
}) {
  const contorno = { acesa: COR.ambar, hoje: COR.ambar, apagada: COR.apagada, futura: COR.linhaFraca }[estado];
  const miolo = { acesa: COR.ambar, hoje: COR.fundo, apagada: COR.apagada, futura: COR.fundo }[estado];
  const linhasCheias = estado === 'hoje' ? Math.round(Math.min(1, Math.max(0, preparo)) * 7) : 0;
  return (
    <svg className="janelinha" width={8 * escala} height={10 * escala} viewBox="0 0 8 10" shapeRendering="crispEdges" aria-hidden="true">
      <path fill={contorno} d="M2 0h4v1h1v1h1v8h-8v-8h1v-1h1z" />
      <path fill={miolo} d="M2 1h4v1h1v7h-6v-7h1z" />
      {linhasCheias > 0 && <path fill={COR.ambar} d={`M1 ${9 - linhasCheias}h6v${linhasCheias}h-6z`} />}
      {estado === 'acesa' && <path fill={COR.fundo} d="M2 5h1v1h1v-1h1v-1h1v-1h1v1h-1v1h-1v1h-1v1h-1v-1h-1z" />}
    </svg>
  );
}
