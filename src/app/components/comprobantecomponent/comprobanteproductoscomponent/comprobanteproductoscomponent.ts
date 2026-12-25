import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { CompraProductoDTO, PrecioProductoDTO, ProductoReconocidoDTO } from '../../../models/CompraProductoDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { Compraproductoservice } from '../../../services/compraproductoservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Productosservice } from '../../../services/productosservice';
import { Renglon, contenidoDe, sugerir } from '../productos-util';

// listo: se sabe qué es y cuánto · duda: falta confirmarlo · fuera: no va a la despensa
type Estado = 'listo' | 'duda' | 'fuera';
interface Fila {
  r: Renglon | null; // null: viene de la lista, sin boleta
  estado: Estado;
  idProducto: number | null;
  sugeridos: number[];
  cantidad: number | null;
  importe: number | null;
  abierta: boolean;
}

// Esto compraste: lo que dice la boleta junto con la lista y la despensa (Figma: Productos de la factura)
@Component({
  selector: 'app-comprobanteproductoscomponent',
  imports: [CurrencyPipe, FormsModule, MatIconModule],
  templateUrl: './comprobanteproductoscomponent.html',
  styleUrl: './comprobanteproductoscomponent.css',
})
export class Comprobanteproductoscomponent implements OnInit {
  private readonly cpS = inject(Compraproductoservice);
  private readonly pS = inject(Productosservice);
  private readonly iS = inject(Itemlistacompraservice);

  renglones = input.required<Renglon[]>();
  cuadra = input(true);
  idLista = input<number | null>(null);
  total = input(0);
  grupo = input('');
  guardando = input(false);
  error = input('');
  guardar = output<CompraProductoDTO[]>();

  cargando = signal(true);
  productos = signal<ProductoDTO[]>([]);
  precios = signal(new Map<number, PrecioProductoDTO>());
  enLista = signal(new Set<number>());
  filas = signal<Fila[]>([]);

  conBoleta = computed(() => this.renglones().length > 0);
  private porId = computed(() => new Map(this.productos().map((p) => [p.idProducto!, p])));
  categorias = computed(() => {
    const m = new Map<string, ProductoDTO[]>();
    this.productos().forEach((p) => m.set(p.categoria, [...(m.get(p.categoria) ?? []), p]));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([nombre, l]) => ({ nombre, l }));
  });
  listas = computed(() => this.filas().filter((f) => f.estado === 'listo'));
  dudas = computed(() => this.filas().filter((f) => f.estado === 'duda').length);
  marcaLista = computed(() => new Set(this.listas().map((f) => f.idProducto!).filter((id) => this.enLista().has(id))).size);
  resumen = computed(() => {
    const l = this.listas().map((f) => `${this.producto(f)?.nombre} +${this.num(f.cantidad)} ${this.producto(f)?.unidad}`);
    return l.length ? l.slice(0, 3).join(' · ') + (l.length > 3 ? ` y ${l.length - 3} más` : '') : 'Todavía nada';
  });

  ngOnInit(): void {
    const r = this.renglones(), lista = this.idLista();
    forkJoin({
      productos: this.pS.list().pipe(catchError(() => of([] as ProductoDTO[]))),
      precios: this.cpS.ultimosPrecios().pipe(catchError(() => of([] as PrecioProductoDTO[]))),
      items: lista ? this.iS.listarPorLista(lista).pipe(catchError(() => of([] as ItemListaCompraListDTO[]))) : of([] as ItemListaCompraListDTO[]),
      ya: lista && !r.length ? this.cpS.yaIngresados(lista).pipe(catchError(() => of([] as number[]))) : of([] as number[]),
      sabe: r.length ? this.cpS.reconocer(r.map((x) => ({ texto: x.texto, codigo: x.codigo }))).pipe(catchError(() => of([] as ProductoReconocidoDTO[]))) : of([] as ProductoReconocidoDTO[]),
    }).subscribe(({ productos, precios, items, ya, sabe }) => {
      this.productos.set(productos.filter((p) => p.activo !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
      this.precios.set(new Map(precios.map((p) => [p.idProducto, p])));
      this.enLista.set(new Set(items.map((i) => i.idProducto)));
      this.filas.set(// Primero lo que hay que confirmar
        r.length ? r.map((x, k) => this.deBoleta(x, sabe[k])).sort((a, b) => Number(b.estado === 'duda') - Number(a.estado === 'duda')) : items.filter((i) => !ya.includes(i.idProducto)).map((i) => this.deLista(i)));
      this.cargando.set(false);
    });
  }

  private deBoleta(r: Renglon, s?: ProductoReconocidoDTO): Fila {
    const importe = this.cuadra() || r.comprobado ? r.importe : null;
    const base: Fila = { r, estado: 'duda', idProducto: null, sugeridos: [], cantidad: null, importe, abierta: false };
    if (s?.conocido) {
      const p = s.idProducto ? this.porId().get(s.idProducto) : null;
      if (!s.idProducto) return { ...base, estado: 'fuera' };
      if (p) {
        const c = s.contenido ?? contenidoDe(r, p.unidad);
        return { ...base, idProducto: p.idProducto, cantidad: this.por(r, c), estado: c ? 'listo' : 'duda', abierta: !c };
      }
    }
    const l = sugerir(r.texto, this.productos(), this.enLista());
    const p = l[0] ? this.porId().get(l[0].idProducto)! : null;
    const c = p ? contenidoDe(r, p.unidad) : null;
    return { ...base, sugeridos: l.map((x) => x.idProducto), idProducto: p?.idProducto ?? null, cantidad: this.por(r, c), estado: l[0]?.seguro && c ? 'listo' : 'duda' };
  }

  private deLista(i: ItemListaCompraListDTO): Fila {
    return { r: null, estado: i.estado === 'COMPRADO' ? 'listo' : 'fuera', idProducto: i.idProducto, sugeridos: [], cantidad: Number(i.cantidad), importe: null, abierta: false };
  }

  private por(r: Renglon, contenido: number | null): number | null {
    return contenido ? Math.round(r.unidades * contenido * 1000) / 1000 : null;
  }

  private cambia(f: Fila, x: Partial<Fila>): void {
    this.filas.update((l) => l.map((y) => (y === f ? { ...y, ...x } : y)));
  }

  producto(f: Fila): ProductoDTO | null {
    return f.idProducto ? this.porId().get(f.idProducto) ?? null : null;
  }

  // «Sí, es ese»: si además se sabe cuánto trae, ya está; si no, se pregunta
  confirmar(f: Fila): void {
    if (f.idProducto && Number(f.cantidad) > 0) this.cambia(f, { estado: 'listo', abierta: false }); else this.cambia(f, { abierta: true });
  }

  elegir(f: Fila, id: number | null): void {
    if (!id) { this.cambia(f, { idProducto: null, cantidad: null }); return; }
    const p = this.porId().get(id)!;
    this.cambia(f, { idProducto: id, cantidad: f.r ? this.por(f.r, contenidoDe(f.r, p.unidad)) : f.cantidad });
  }

  cantidad(f: Fila, v: number | null): void { this.cambia(f, { cantidad: v }); }
  importe(f: Fila, v: number | null): void { this.cambia(f, { importe: v }); }
  abrir(f: Fila): void { this.cambia(f, { abierta: !f.abierta }); }
  noVa(f: Fila): void { this.cambia(f, { estado: 'fuera', abierta: false }); }
  marcar(f: Fila): void { this.cambia(f, { estado: f.estado === 'listo' ? 'fuera' : 'listo' }); }
  marcarTodo(): void { this.filas.update((l) => l.map((f) => ({ ...f, estado: 'listo' as Estado }))); }

  num(n: number | null): string {
    return Number(n ?? 0).toLocaleString('es-PE', { maximumFractionDigits: 3 });
  }

  porUnidad(f: Fila): number | null {
    return f.importe && Number(f.cantidad) > 0 ? f.importe / Number(f.cantidad) : null;
  }

  // Lo que se vende por gramo se entiende mejor por kilo
  precio(f: Fila): { valor: number; por: string } | null {
    const u = this.porUnidad(f), unidad = this.producto(f)?.unidad ?? '';
    if (!u) return null;
    return unidad === 'g' ? { valor: u * 1000, por: 'kg' } : unidad === 'ml' ? { valor: u * 1000, por: 'L' } : { valor: u, por: unidad };
  }

  // Cuánto cambió frente a la última compra; se ignoran los céntimos del redondeo
  cambio(f: Fila): { sube: boolean; texto: string } | null {
    const antes = f.idProducto ? this.precios().get(f.idProducto) : null, ahora = this.porUnidad(f);
    if (!antes || !ahora || f.estado !== 'listo' || Math.abs(ahora - antes.precio) * Number(f.cantidad) < 0.05) return null;
    const p = Math.round((Math.abs(ahora - antes.precio) / antes.precio) * 100);
    return p ? { sube: ahora > antes.precio, texto: `${ahora > antes.precio ? 'Subió' : 'Bajó'} ${p} %` } : null;
  }

  faltaCantidad = computed(() => this.listas().some((f) => !(Number(f.cantidad) > 0)));

  enviar(): void {
    if (this.guardando() || this.faltaCantidad()) return;
    // Lo que quedó en duda no se manda: ni sube la despensa ni se aprende mal
    this.guardar.emit(this.filas().filter((f) => f.estado === 'listo' || (f.estado === 'fuera' && f.r)).map((f) => ({
      texto: f.r?.texto ?? null, codigo: f.r?.codigo ?? null, unidades: f.r?.unidades ?? null,
      idProducto: f.estado === 'listo' ? f.idProducto : null, cantidad: f.estado === 'listo' ? Number(f.cantidad) : null,
      importe: f.importe !== null && Number(f.importe) >= 0 ? Math.round(Number(f.importe) * 100) / 100 : null,
    })));
  }

  soloGasto(): void {
    if (!this.guardando()) this.guardar.emit([]);
  }
}
