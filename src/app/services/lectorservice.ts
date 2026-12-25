import { Injectable } from '@angular/core';
import { Lectura, juntar } from '../components/comprobantecomponent/lectura-util';
import { hoyISO } from '../components/usuarioscomponent/usuarias-util';

export interface FotoLista {
  archivo: File;      // lo que se sube: JPG derecho y sin ubicación
  vista: string;      // dirección local para mostrarla
  problema: '' | 'borrosa' | 'oscura' | 'pequena';
  renglonesPdf: string[] | null; // si era un PDF, sus letras exactas
  lienzo: HTMLCanvasElement;
}

const LADO_MAX = 2600;
const PAGINAS_MAX = 6;

// Prepara la foto del comprobante y la lee dentro del mismo equipo (public/lector/worker.js)
@Injectable({
  providedIn: 'root',
})
export class Lectorservice {
  private worker: Worker | null = null;
  private turno = 0;

  // Vuelve a dibujar la foto: así queda derecha, con buen tamaño y sin los datos de ubicación del celular
  async preparar(archivo: File): Promise<FotoLista> {
    const pdf = archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name);
    const { lienzo, renglones } = pdf ? await this.dePdf(archivo) : { lienzo: await this.deFoto(archivo), renglones: null };
    const blob = await new Promise<Blob>((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar la foto.'))), 'image/jpeg', 0.88));
    return {
      archivo: new File([blob], 'comprobante.jpg', { type: 'image/jpeg' }), vista: URL.createObjectURL(blob),
      problema: pdf ? '' : this.revisar(lienzo), renglonesPdf: renglones, lienzo,
    };
  }

  // Lee el QR y las letras. Si algo tarda demasiado, devuelve lo que se alcanzó a leer
  async leer(f: FotoLista, limite = 45_000): Promise<{ lectura: Lectura; renglones: string[]; completo: boolean }> {
    const foto = await createImageBitmap(f.lienzo);
    let qr: string | null = null, votos: Record<string, number> = {}, renglones = f.renglonesPdf ?? [], completo = !!renglones.length;
    const id = ++this.turno;
    await new Promise<void>((listo) => {
      const w = this.obtener();
      const reloj = setTimeout(() => { this.apagar(); fin(); }, limite);
      const fin = () => { clearTimeout(reloj); w.onmessage = null; w.onerror = null; listo(); };
      w.onerror = () => { this.apagar(); fin(); };
      w.onmessage = ({ data }) => {
        if (data.id !== id) return;
        if (data.tipo === 'qr') {
          qr = data.texto; votos = data.votos;
          if (f.renglonesPdf?.length) fin(); // un PDF ya trae sus letras: no hace falta leerlas de la imagen
        } else if (data.tipo === 'letras') { renglones = data.renglones; completo = true; fin(); } else fin();
      };
      w.postMessage({ id, foto, soloQR: !!f.renglonesPdf?.length }, [foto]);
    });
    return { lectura: juntar(qr, votos, renglones, hoyISO()), renglones, completo };
  }

  private obtener(): Worker {
    return (this.worker ??= new Worker('/lector/worker.js', { type: 'module' }));
  }

  private apagar(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  private async deFoto(archivo: File): Promise<HTMLCanvasElement> {
    const im = await createImageBitmap(archivo);
    const k = Math.min(1, LADO_MAX / Math.max(im.width, im.height));
    const c = this.lienzo(im.width * k, im.height * k);
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
    im.close();
    return c;
  }

  // Todas las hojas del PDF, una debajo de otra
  private async dePdf(archivo: File): Promise<{ lienzo: HTMLCanvasElement; renglones: string[] }> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = '/lector/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ data: await archivo.arrayBuffer() }).promise;
    if (doc.numPages > PAGINAS_MAX) throw new Error(`Ese PDF tiene ${doc.numPages} hojas. Sube solo las del comprobante (máximo ${PAGINAS_MAX}).`);
    const hojas: HTMLCanvasElement[] = [];
    const renglones: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      const v = p.getViewport({ scale: 1240 / p.getViewport({ scale: 1 }).width });
      const c = this.lienzo(v.width, v.height);
      await p.render({ canvas: c, viewport: v }).promise;
      hojas.push(this.sinBlancoAbajo(c));
      const palabras = (await p.getTextContent()).items.filter((x) => 'str' in x && x.str.trim()).map((x: any) => ({ t: x.str as string, x: x.transform[4], y: x.transform[5], h: x.height || 8 }));
      palabras.sort((a, b) => b.y - a.y || a.x - b.x);
      const filas: { y: number; p: typeof palabras }[] = [];
      for (const w of palabras) {
        const u = filas[filas.length - 1];
        if (u && Math.abs(u.y - w.y) < w.h * 0.5) u.p.push(w); else filas.push({ y: w.y, p: [w] });
      }
      renglones.push(...filas.map((f) => f.p.sort((a, b) => a.x - b.x).map((w) => w.t).join(' ')));
    }
    const todo = this.lienzo(Math.max(...hojas.map((h) => h.width)), hojas.reduce((s, h) => s + h.height, 0));
    const x = todo.getContext('2d')!;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, todo.width, todo.height);
    let y = 0;
    for (const h of hojas) { x.drawImage(h, 0, y); y += h.height; }
    return { lienzo: todo, renglones };
  }

  // ¿Se va a leer al imprimirla? Mira el tamaño, la luz y qué tan marcados están los bordes de las letras
  private revisar(c: HTMLCanvasElement): FotoLista['problema'] {
    if (Math.max(c.width, c.height) < 1200) return 'pequena';
    const w = Math.min(1400, c.width), h = Math.min(1400, c.height);
    const d = c.getContext('2d')!.getImageData(Math.floor((c.width - w) / 2), Math.floor((c.height - h) / 2), w, h).data;
    const g = new Float32Array(w * h);
    let suma = 0;
    for (let i = 0; i < g.length; i++) { g[i] = 0.3 * d[4 * i] + 0.59 * d[4 * i + 1] + 0.11 * d[4 * i + 2]; suma += g[i]; }
    const luz = suma / g.length;
    if (luz < 55) return 'oscura';
    const cuenta = new Uint32Array(1021);
    let n = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      cuenta[Math.min(1020, Math.round(Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w])))]++;
      n++;
    }
    let acumulado = 0, borde = 0;
    while (borde < 1020 && (acumulado += cuenta[borde]) < n * 0.99) borde++;
    return borde / luz < 0.18 ? 'borrosa' : '';
  }

  // Los PDF de tiendas suelen traer mucho papel vacío al final
  private sinBlancoAbajo(c: HTMLCanvasElement): HTMLCanvasElement {
    const x = c.getContext('2d')!;
    const d = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer);
    let i = d.length - 1;
    while (i >= 0 && d[i] === 0xffffffff) i--;
    const alto = Math.min(c.height, Math.ceil((i + 1) / c.width) + 40);
    if (alto >= c.height - 40) return c;
    const r = this.lienzo(c.width, Math.max(200, alto));
    r.getContext('2d')!.drawImage(c, 0, 0);
    return r;
  }

  private lienzo(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    return c;
  }
}
