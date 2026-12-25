// Lee el QR de SUNAT (RUC|tipo|serie|número|IGV|total|fecha|…) aunque el papel esté gastado:
// prueba varios tamaños y, si no se lee completo, junta los pedazos que se repiten.
const IGV = /\|(0?[13])\|([FBE][A-Z0-9]{3})\|([\d ]{1,9})\|(\d+\.\d{1,2})\|(\d+(?:\.\d{1,2})?)/;

// El IGV sirve para saber si el total se leyó bien (18 % incluido en el precio)
export const igvCuadra = (total, igv) => Math.abs((total / 1.18) * 0.18 - igv) < 0.02;

export function angulo(p) {
  return (Math.atan2(p.topRight.y - p.topLeft.y, p.topRight.x - p.topLeft.x) * 180) / Math.PI;
}

export async function leerQR(c, lienzo, leer) {
  const datos = (w, h, x = 0, y = 0, aw = c.width, ah = c.height) => {
    const k = lienzo(w, h);
    const t = k.getContext('2d', { willReadFrequently: true });
    t.drawImage(c, x, y, aw, ah, 0, 0, k.width, k.height);
    return t.getImageData(0, 0, k.width, k.height);
  };
  const completo = (r) => r.text && !r.error && r.text.split('|').length >= 7;
  for (const w of [c.width, 1300, 900, 600]) {
    if (w > c.width) continue;
    for (const r of await leer(datos(w, (c.height * w) / c.width))) if (completo(r)) return { texto: r.text, votos: {}, pos: r.position };
  }
  const votos = {};
  const anota = (t) => {
    const m = IGV.exec(t);
    if (m && igvCuadra(+m[5], +m[4])) { const k = [+m[1], m[2], +m[3].replace(/ /g, '0'), m[5]].join('|'); votos[k] = (votos[k] ?? 0) + 1; }
  };
  let pos = null, zona = null;
  for (const w of [c.width, 1100, 800]) {
    if (w > c.width) continue;
    for (const r of await leer(datos(w, (c.height * w) / c.width), true)) {
      if (r.text) anota(r.text);
      if (!r.position || zona) continue;
      const e = c.width / w, q = Object.values(r.position).filter((v) => v && typeof v.x === 'number');
      const x0 = Math.min(...q.map((v) => v.x)) * e, x1 = Math.max(...q.map((v) => v.x)) * e, y0 = Math.min(...q.map((v) => v.y)) * e, y1 = Math.max(...q.map((v) => v.y)) * e;
      if (x1 - x0 > 60) { zona = [x0 - (x1 - x0) * 0.12, y0 - (y1 - y0) * 0.12, (x1 - x0) * 1.24, (y1 - y0) * 1.24]; pos = r.position; }
    }
  }
  if (zona) {
    for (const w of [180, 222, 260, 300, 360, 420, 500, 600]) for (const d of [0, 0.03, -0.04]) {
      const k = datos(w, w, zona[0] - zona[2] * d, zona[1] - zona[3] * d, zona[2] * (1 + 2 * d), zona[3] * (1 + 2 * d));
      for (const r of await leer(k, true)) { if (completo(r)) return { texto: r.text, votos: {}, pos }; if (r.text) anota(r.text); }
    }
  }
  return { texto: null, votos, pos };
}
