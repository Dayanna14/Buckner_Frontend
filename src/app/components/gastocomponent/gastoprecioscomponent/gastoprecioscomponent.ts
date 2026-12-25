import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { PrecioProductoDTO } from '../../../models/CompraProductoDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { Compraproductoservice } from '../../../services/compraproductoservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Productosservice } from '../../../services/productosservice';
import { hoyISO } from '../../usuarioscomponent/usuarias-util';
import { cambios, costoLista, medida, tiendasDe } from '../precios-util';

// Precios: qué subió, qué bajó, dónde cuesta menos y cuánto costaría la próxima lista (Figma: Precios)
@Component({
  selector: 'app-gastoprecioscomponent',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, MatIconModule],
  templateUrl: './gastoprecioscomponent.html',
  styleUrl: './gastoprecioscomponent.css',
})
export class Gastoprecioscomponent implements OnInit {
  private readonly cpS = inject(Compraproductoservice);
  private readonly pS = inject(Productosservice);
  private readonly lS = inject(Listacompraservice);
  private readonly iS = inject(Itemlistacompraservice);

  cargando = signal(true);
  error = signal('');
  historial = signal<PrecioProductoDTO[]>([]);
  productos = signal<ProductoDTO[]>([]);
  proximas = signal<{ lista: ListaCompraListDTO; items: ItemListaCompraListDTO[] }[]>([]); // la de la semana y la de Makro
  elegido = signal<number | null>(null);
  busca = signal('');
  todos = signal(false);
  medida = medida;

  private lCambios = computed(() => cambios(this.historial(), this.productos()));
  filtrados = computed(() => {
    const q = this.sinTildes(this.busca());
    return this.lCambios().filter((c) => !q || this.sinTildes(c.p.nombre).includes(q));
  });
  visibles = computed(() => (this.todos() || this.busca() ? this.filtrados() : this.filtrados().slice(0, 12)));
  producto = computed(() => this.productos().find((p) => p.idProducto === this.elegido()) ?? null);
  tiendas = computed(() => (this.elegido() ? tiendasDe(this.historial(), this.elegido()!) : []));
  costos = computed(() => this.proximas().map((x) => ({ ...x, nombre: x.lista.tipo === 'MAKRO' ? 'Makro' : 'Mercado', c: costoLista(x.items, this.historial()) })).filter((x) => x.c.productos));

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    forkJoin({
      h: this.cpS.historial(), p: this.pS.list(),
      l: this.lS.list().pipe(
        switchMap((l) => {
          // La próxima de cada tipo; si no hay, la última que sigue abierta
          const abiertas = l.filter((x) => !x.cerrada).sort((a, b) => a.fecha.localeCompare(b.fecha));
          const proxima = (de: ListaCompraListDTO[]) => de.find((x) => x.fecha >= hoyISO()) ?? de[de.length - 1];
          const dos = [proxima(abiertas.filter((x) => x.tipo !== 'MAKRO')), proxima(abiertas.filter((x) => x.tipo === 'MAKRO'))].filter((x) => !!x);
          return dos.length ? forkJoin(dos.map((lista) => this.iS.listarPorLista(lista.idLista).pipe(map((items) => ({ lista, items }))))) : of([]);
        }),
        catchError(() => of([] as { lista: ListaCompraListDTO; items: ItemListaCompraListDTO[] }[]))),
    }).subscribe({
      next: ({ h, p, l }) => {
        this.historial.set(h);
        this.productos.set(p);
        this.proximas.set(l);
        // Empieza con uno que se haya comprado en varias tiendas
        const c = this.lCambios();
        this.elegido.set((c.find((x) => tiendasDe(h, x.p.idProducto!).length > 1) ?? c[0])?.p.idProducto ?? null);
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.error.set(e?.error?.message ?? 'No se pudieron cargar los precios.'); },
    });
  }

  ver(id: number): void {
    this.elegido.set(id);
    // En el celular la comparación queda más arriba
    if (matchMedia('(max-width:899px)').matches) document.getElementById('tiendas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private sinTildes(t: string): string {
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
}
