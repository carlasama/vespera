import type { ReactNode } from 'react';

/**
 * Cartão em forma de janela: barra com "•••" e um rótulo curto.
 * Cada cartão é uma janela do castelo. A barra é só decoração (sem botão de fechar).
 */
export function Janela({ rotulo, children, className }: { rotulo: string; children: ReactNode; className?: string }) {
  return (
    <div className={`janela ${className ?? ''}`}>
      <JanelaBarra rotulo={rotulo} />
      <div className="janela__corpo">{children}</div>
    </div>
  );
}

export function JanelaBarra({ rotulo }: { rotulo: string }) {
  return (
    <div className="janela__barra">
      <span className="janela__pontos" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>{rotulo}</span>
    </div>
  );
}

/** Três palavras pequenas no canto do cartão. Decorativas: o sentido está no título. */
export function TresPalavras({ palavras }: { palavras: [string, string, string] }) {
  return (
    <p className="tres-palavras" aria-hidden="true">
      {palavras[0]}
      <br />
      {palavras[1]}
      <br />
      {palavras[2]}
    </p>
  );
}
