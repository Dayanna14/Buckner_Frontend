// Dibujito para un producto según su nombre o categoría
export function emojiProducto(texto: string): string {
  const n = texto.toLowerCase();
  if (/leche|yogur|queso/.test(n)) return '🥛';
  if (/arroz/.test(n)) return '🍚';
  if (/lenteja|menestr|frejol|garbanzo/.test(n)) return '🫘';
  if (/aceite/.test(n)) return '🫒';
  if (/huevo/.test(n)) return '🥚';
  if (/pan\b/.test(n)) return '🍞';
  if (/az[uú]car|sal\b/.test(n)) return '🧂';
  if (/papel|jab[oó]n|detergente|lej[ií]a|limpieza/.test(n)) return '🧼';
  if (/pescado|at[uú]n/.test(n)) return '🐟';
  if (/carne|pollo/.test(n)) return '🍗';
  if (/verdura|fruta|tomate|cebolla|papa|zanahoria/.test(n)) return '🥕';
  return '📦';
}
