/** Região que leitores de tela anunciam quando o texto muda. */
export function Anuncio({ texto }: { texto: string }) {
  return (
    <p className="so-leitor" role="status" aria-live="polite">
      {texto}
    </p>
  );
}
