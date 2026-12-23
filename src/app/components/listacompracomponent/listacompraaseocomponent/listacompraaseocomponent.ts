import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Productoservice } from '../../../services/productoservice';
import { Usersservice } from '../../../services/usersservice';
import { Roleservice } from '../../../services/roleservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Ui } from '../../../services/uiservice';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ListaCompraInsertDTO } from '../../../models/ListaCompraInsertDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { idsConRol } from '../../ayudacomponent/pedidos-util';
import { hoyISO, textoError } from '../../usuarioscomponent/usuarias-util';
import { TIPO_PERSONAL, cantidadTexto, productosDeAseo, separarListas, textoEstado } from '../aseo-util';

// «Mi lista de aseo»: la chica pide sus cosas de aseo personal para la compra de Makro.
// Solo la ven ella y la administración (Rocío), que marca qué se compró.
@Component({
  selector: 'app-listacompraaseocomponent',
  imports: [FormsModule, MatIconModule],
  templateUrl: './listacompraaseocomponent.html',
  styleUrl: './listacompraaseocomponent.css',
})
export class Listacompraaseocomponent implements OnInit {
  cargando: boolean = true;
  guardando: boolean = false;
  miId: number = 0;
  admins: number[] = [];
  productos: ProductoListDTO[] = [];
  abierta: ListaCompraListDTO | null = null;
  items: ItemListaCompraListDTO[] = [];
  anteriores: { lista: ListaCompraListDTO; items: ItemListaCompraListDTO[] }[] = [];

  // Formulario para agregar
  idProducto: number = 0;
  cantidad: number = 1;
  nota: string = '';

  enviadaEl: string | null = null;
  estado = textoEstado;
  cant = cantidadTexto;

  constructor(
    private lS: Listacompraservice,
    private iS: Itemlistacompraservice,
    private pS: Productoservice,
    private uS: Usersservice,
    private rS: Roleservice,
    private nS: Notificacionesservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  // Productos que todavía no están en la lista
  get disponibles(): ProductoListDTO[] {
    const usados = new Set(this.items.map((i) => i.idProducto));
    return this.productos.filter((p) => !usados.has(p.idProducto));
  }

  cargar(): void {
    forkJoin({
      yo: this.uS.yo(),
      productos: this.pS.list(),
      listas: this.lS.personales(),
      roles: this.rS.list().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ yo, productos, listas, roles }) => {
        this.miId = yo.id ?? 0;
        this.admins = idsConRol(roles, 'ADMIN');
        this.productos = productosDeAseo(productos);
        const { abierta, anteriores } = separarListas(listas, this.miId);
        this.abierta = abierta;
        this.enviadaEl = abierta ? localStorage.getItem(this.claveEnvio(abierta.idLista)) : null;
        const pedidos = [abierta, ...anteriores].filter((l): l is ListaCompraListDTO => !!l)
          .map((l) => this.iS.listarPorLista(l.idLista).pipe(catchError(() => of([] as ItemListaCompraListDTO[]))));
        if (!pedidos.length) { this.terminar([], anteriores); return; }
        forkJoin(pedidos).subscribe((todos) => {
          const deAbierta = abierta ? todos.shift() ?? [] : [];
          this.terminar(deAbierta, anteriores, todos);
        });
      },
      error: (e) => { this.cargando = false; this.ui.error(textoError(e, 'No se pudo cargar tu lista')); this.cdr.detectChanges(); },
    });
  }

  private terminar(items: ItemListaCompraListDTO[], anteriores: ListaCompraListDTO[], itemsAnteriores: ItemListaCompraListDTO[][] = []): void {
    this.items = items.sort((a, b) => a.nombreProducto.localeCompare(b.nombreProducto, 'es'));
    this.anteriores = anteriores.map((lista, i) => ({ lista, items: itemsAnteriores[i] ?? [] }));
    this.idProducto = this.disponibles[0]?.idProducto ?? 0;
    this.cargando = false;
    this.cdr.detectChanges();
  }

  private claveEnvio(idLista: number): string {
    return `rb-aseo-enviada-${idLista}`;
  }

  // Abre la lista (si no tiene una) y agrega el producto
  agregar(): void {
    const cantidad = Number(this.cantidad);
    if (!this.idProducto || !(cantidad > 0) || this.guardando) return;
    this.guardando = true;
    const seguir = (lista: ListaCompraListDTO) => {
      const item: ItemListaCompraInsertDTO = {
        idItem: null, cantidad, precioUnitario: null, estado: 'PENDIENTE',
        idLista: lista.idLista, idProducto: this.idProducto, nota: this.nota.trim() || null,
      };
      this.iS.insert(item).subscribe({
        next: () => { this.nota = ''; this.cantidad = 1; this.guardando = false; this.marcarCambio(); this.cargar(); },
        error: (e) => { this.guardando = false; this.ui.error(textoError(e, 'No se pudo agregar')); this.cdr.detectChanges(); },
      });
    };
    if (this.abierta) { seguir(this.abierta); return; }
    const nueva: ListaCompraInsertDTO = { idLista: null, fecha: hoyISO(), tipo: TIPO_PERSONAL, cerrada: false, idUsuario: this.miId };
    this.lS.insert(nueva).subscribe({
      next: (l) => { this.abierta = l; seguir(l); },
      error: (e) => { this.guardando = false; this.ui.error(textoError(e, 'No se pudo abrir tu lista')); this.cdr.detectChanges(); },
    });
  }

  cambiarCantidad(i: ItemListaCompraListDTO, delta: number): void {
    const cantidad = Math.max(1, (Number(i.cantidad) || 0) + delta);
    if (cantidad === Number(i.cantidad)) return;
    this.guardar(i, { cantidad });
  }

  guardarNota(i: ItemListaCompraListDTO, nota: string): void {
    if ((i.nota ?? '') === nota.trim()) return;
    this.guardar(i, { nota: nota.trim() || null });
  }

  private guardar(i: ItemListaCompraListDTO, cambio: Partial<ItemListaCompraInsertDTO>): void {
    const obj: ItemListaCompraInsertDTO = {
      idItem: i.idItem, cantidad: i.cantidad, precioUnitario: i.precioUnitario, estado: i.estado,
      idLista: i.idLista, idProducto: i.idProducto, nota: i.nota, ...cambio,
    };
    this.iS.update(obj).subscribe({
      next: () => { Object.assign(i, cambio); this.marcarCambio(); this.cdr.detectChanges(); },
      error: (e) => this.ui.error(textoError(e, 'No se pudo guardar')),
    });
  }

  quitar(i: ItemListaCompraListDTO): void {
    this.iS.delete(i.idItem).subscribe({
      next: () => { this.items = this.items.filter((x) => x !== i); this.marcarCambio(); this.idProducto ||= this.disponibles[0]?.idProducto ?? 0; this.cdr.detectChanges(); },
      error: (e) => this.ui.error(textoError(e, 'No se pudo quitar')),
    });
  }

  // Si cambia algo después de avisar, hay que volver a avisar
  private marcarCambio(): void {
    if (this.abierta && this.enviadaEl) {
      localStorage.removeItem(this.claveEnvio(this.abierta.idLista));
      this.enviadaEl = null;
    }
  }

  avisar(): void {
    if (!this.abierta || !this.items.length || this.guardando) return;
    if (!this.admins.length) { this.ui.error('No hay a quién avisar todavía'); return; }
    this.guardando = true;
    const n = this.items.length;
    const mensaje = `Hay una lista de aseo nueva para la compra de Makro (${n} producto${n === 1 ? '' : 's'}). Revísala en Compras › Listas de aseo.`;
    this.nS.avisarVarias(this.admins, 'COMPRA', mensaje, this.abierta.idLista).subscribe({
      next: () => {
        const cuando = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
        localStorage.setItem(this.claveEnvio(this.abierta!.idLista), cuando);
        this.enviadaEl = cuando;
        this.guardando = false;
        this.ui.exito('Listo, le avisamos a la administración');
        this.cdr.detectChanges();
      },
      error: () => { this.guardando = false; this.ui.error('No se pudo avisar'); this.cdr.detectChanges(); },
    });
  }

  fechaTexto(iso: string): string {
    const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  }
}
