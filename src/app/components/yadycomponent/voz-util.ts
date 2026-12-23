// Voz de RedBeca: lee textos en voz alta con la voz del propio navegador
// (Web Speech API: gratis, sin claves y sin mandar nada a otro servidor).

export const puedeHablar = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window;

// Quita emojis y adornos que la voz leería raro
export function limpiarParaVoz(texto: string): string {
  return texto
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}✦•·]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Lee el texto. Devuelve false si el navegador no puede hablar.
export function hablar(texto: string, alTerminar?: () => void): boolean {
  if (!puedeHablar()) return false;
  const voz = window.speechSynthesis;
  voz.cancel();
  const u = new SpeechSynthesisUtterance(limpiarParaVoz(texto));
  u.lang = 'es-PE';
  const es = voz.getVoices().find((v) => v.lang?.toLowerCase().startsWith('es'));
  if (es) u.voice = es;
  u.rate = 1;
  u.onend = () => alTerminar?.();
  u.onerror = () => alTerminar?.();
  voz.speak(u);
  return true;
}

export function callar(): void {
  if (puedeHablar()) window.speechSynthesis.cancel();
}
