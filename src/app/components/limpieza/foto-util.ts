// Revisa en el mismo celular si la foto de la zona salió bien (sin mandarla a ninguna IA):
// mide la luz y la nitidez de la imagen con un canvas. Solo avisa; no impide subirla.

export interface CalidadFoto { luz: number; nitidez: number; aviso: string }

// Calcula brillo promedio (0-255) y nitidez (varianza del borde, «Laplaciano»)
export function medirCalidad(gris: Uint8ClampedArray | number[], ancho: number, alto: number): { luz: number; nitidez: number } {
  let suma = 0;
  for (let i = 0; i < gris.length; i++) suma += gris[i];
  const luz = suma / gris.length;
  let n = 0, m = 0, m2 = 0;
  for (let y = 1; y < alto - 1; y++) {
    for (let x = 1; x < ancho - 1; x++) {
      const i = y * ancho + x;
      const lap = 4 * gris[i] - gris[i - 1] - gris[i + 1] - gris[i - ancho] - gris[i + ancho];
      n++; const d = lap - m; m += d / n; m2 += d * (lap - m);
    }
  }
  return { luz, nitidez: n > 1 ? m2 / (n - 1) : 0 };
}

export function avisoCalidad(luz: number, nitidez: number): string {
  if (luz < 55) return 'salió muy oscura: prende la luz o abre la cortina';
  if (luz > 235) return 'salió muy clara: evita apuntar a la ventana';
  if (nitidez < 35) return 'salió borrosa: sostén el celular quieto un segundo';
  return '';
}

export async function revisarFoto(archivo: Blob): Promise<CalidadFoto> {
  const bmp = await createImageBitmap(archivo);
  const escala = Math.min(1, 320 / Math.max(bmp.width, bmp.height));
  const ancho = Math.max(3, Math.round(bmp.width * escala));
  const alto = Math.max(3, Math.round(bmp.height * escala));
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, ancho, alto);
  bmp.close();
  const px = ctx.getImageData(0, 0, ancho, alto).data;
  const gris = new Uint8ClampedArray(ancho * alto);
  for (let i = 0, j = 0; i < px.length; i += 4, j++) gris[j] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  const { luz, nitidez } = medirCalidad(gris, ancho, alto);
  return { luz, nitidez, aviso: avisoCalidad(luz, nitidez) };
}
