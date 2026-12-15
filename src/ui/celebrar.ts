import confetti from 'canvas-confetti';

let disparar: confetti.CreateTypes | null = null;

function reduzirAnimacoes(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduzirAnimacoes === 'sim';
}

/**
 * Microcelebração: confete curto e vibração leve (só onde o aparelho permite).
 * Nada disso acontece com "reduzir animações" ligado.
 * O confete roda sem Web Worker para respeitar a política de segurança do app.
 */
export function celebrar(forte = true): void {
  if (reduzirAnimacoes()) return;
  if (!disparar) {
    const tela = document.createElement('canvas');
    tela.setAttribute('aria-hidden', 'true');
    tela.className = 'confete';
    document.body.appendChild(tela);
    disparar = confetti.create(tela, { resize: true, useWorker: false });
  }
  void disparar({
    particleCount: forte ? 90 : 30,
    spread: 70,
    startVelocity: forte ? 38 : 24,
    ticks: 140,
    origin: { y: 0.55 },
    colors: ['#F2A93B', '#7C86E8', '#EEF1FA'],
    shapes: ['square'],
    flat: true,
    disableForReducedMotion: true,
  });
  navigator.vibrate?.(forte ? [20, 40, 30] : 15);
}
