// Lluvia de estrellitas ✦ cuando la chica termina algo importante
export function celebrar(): void {
  if (typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const capa = document.createElement('div');
  capa.className = 'rb-celebra';
  capa.setAttribute('aria-hidden', 'true');
  const simbolos = ['✦', '✧', '★', '✦', '💜'];
  for (let i = 0; i < 28; i++) {
    const s = document.createElement('span');
    s.textContent = simbolos[i % simbolos.length];
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDelay = Math.random() * 0.4 + 's';
    s.style.fontSize = 14 + Math.random() * 18 + 'px';
    s.style.setProperty('--giro', (Math.random() * 360 - 180).toFixed(0) + 'deg');
    capa.appendChild(s);
  }
  document.body.appendChild(capa);
  setTimeout(() => capa.remove(), 2200);
}
