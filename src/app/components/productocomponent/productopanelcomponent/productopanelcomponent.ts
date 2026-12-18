import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Escanercomponent } from '../../escanercomponent/escanercomponent';
import { forkJoin } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { ReporteDespensaListDTO } from '../../../models/ReporteDespensaListDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { Productoservice } from '../../../services/productoservice';
import { Reportedespensaservice } from '../../../services/reportedespensaservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Listacompraservice } from '../../../services/listacompraservice';

interface Fila {
  p: ProductoListDTO;
  dias: number | null; // cuántos días alcanza (null = no se sabe)
  estado: 'acabo' | 'acabarse' | 'poco' | 'bien';
}

// Despensa de la asistenta (igual al Figma). La tabla del CRUD sigue en /despensa/listar.
@Component({
  selector: 'app-productopanelcomponent',
  imports: [DatePipe, DecimalPipe, RouterLink, MatSnackBarModule],
  templateUrl: './productopanelcomponent.html',
  styleUrl: './productopanelcomponent.css',
})
export class Productopanelcomponent implements OnInit {
  cargando: boolean = true;
  filas: Fila[] = [];
  movimientos: ReporteDespensaListDTO[] = [];
  listas: ListaCompraListDTO[] = [];
  precios = new Map<number, number>(); // último precio pagado por producto
  categorias: string[] = [];
  categoria: string = '';
  elegidos = new Set<number>();

  constructor(
    private pS: Productoservice,
    private rS: Reportedespensaservice,
    private iS: Itemlistacompraservice,
    private lS: Listacompraservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  // 📷 Escanear: si el producto ya está en la despensa, se abre para editarlo.
  // Si no está, se abre «Registrar producto» con el código (y Open Food Facts llena el nombre).
  escanear(): void {
    this.dialog.open(Escanercomponent, { panelClass: 'rb-dialogo' }).afterClosed().subscribe((codigo?: string) => {
      if (!codigo) return;
      this.pS.buscarPorCodigoBarras(codigo).subscribe({
        next: (p) => this.router.navigate(['/despensa/editar', p.idProducto]),
        error: () => this.router.navigate(['/despensa/insertar'], { queryParams: { codigo } }),
      });
    });
  }

  cargar(): void {
    forkJoin({ productos: this.pS.list(), reportes: this.rS.list(), items: this.iS.list(), listas: this.lS.list() }).subscribe({
      next: ({ productos, reportes, items, listas }) => {
        this.filas = productos
          .map((p) => {
            const dias = p.consumoDiario > 0 ? p.stockEstimado / p.consumoDiario : null;
            const estado: Fila['estado'] = p.stockEstimado <= 0 ? 'acabo' : dias !== null && dias <= 3 ? 'acabarse' : dias !== null && dias <= 7 ? 'poco' : 'bien';
            return { p, dias, estado };
          })
          .sort((a, b) => (a.dias ?? 999) - (b.dias ?? 999));
        this.categorias = [...new Set(productos.map((p) => p.categoria))].sort();
        this.movimientos = [...reportes].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.idReporte - a.idReporte).slice(0, 3);
        this.listas = listas;
        items.filter((i) => i.precioUnitario).forEach((i) => this.precios.set(i.productoIdProducto, i.precioUnitario!));
        this.elegidos = new Set(this.reponer.map((f) => f.p.idProducto));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar la despensa', 'error');
      },
    });
  }

  get visibles(): Fila[] {
    return this.categoria ? this.filas.filter((f) => f.p.categoria === this.categoria) : this.filas;
  }
  get porAcabarse(): number { return this.filas.filter((f) => f.estado === 'acabarse' || f.estado === 'poco').length; }
  get seAcabaron(): number { return this.filas.filter((f) => f.estado === 'acabo').length; }
  get valor(): number {
    return this.filas.reduce((s, f) => s + Math.max(0, f.p.stockEstimado) * (this.precios.get(f.p.idProducto) ?? 0), 0);
  }
  get reponer(): Fila[] { return this.filas.filter((f) => f.estado !== 'bien'); }

  // Lo que conviene comprar: lo de una semana
  paraUnaSemana(p: ProductoListDTO): number {
    return Math.max(1, Math.ceil(p.consumoDiario * 7 - Math.max(0, p.stockEstimado)));
  }

  ancho(f: Fila): number {
    if (f.p.stockEstimado <= 0) return 3;
    return f.dias === null ? 100 : Math.max(6, Math.min(100, (f.dias / 21) * 100));
  }

  dura(f: Fila): string {
    if (f.p.stockEstimado <= 0 || f.dias === null) return 'Dura —';
    const d = Math.floor(f.dias);
    if (d >= 14) return `Dura ${Math.floor(d / 7)} semanas`;
    return d === 1 ? 'Dura 1 día' : `Dura ${d} días`;
  }

  marcar(id: number): void {
    if (this.elegidos.has(id)) this.elegidos.delete(id);
    else this.elegidos.add(id);
  }

  // Agrega lo elegido a la lista de mercado abierta
  agregarACompras(): void {
    const lista = this.listas.filter((l) => !l.cerrada).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
    if (!lista) {
      this.notificar('No hay una lista de compras abierta. Crea una en Compras', 'advertencia');
      return;
    }
    const elegidas = this.reponer.filter((f) => this.elegidos.has(f.p.idProducto));
    if (!elegidas.length) return;
    forkJoin(
      elegidas.map((f) => {
        const dto: ItemListaCompraInsertDTO = {
          idItem: 0,
          listaIdLista: lista.idLista,
          productoIdProducto: f.p.idProducto,
          cantidad: this.paraUnaSemana(f.p),
          precioUnitario: null,
          estado: 'PENDIENTE',
        };
        return this.iS.insert(dto);
      }),
    ).subscribe({
      next: () => this.notificar(`Listo, ${elegidas.length} productos agregados a compras ✦`, 'exito'),
      error: (err) => this.notificar(err?.error?.message ?? 'No se pudo agregar', 'error'),
    });
  }

  emoji(p: ProductoListDTO): string {
    const n = p.nombre.toLowerCase();
    const c = p.categoria.toLowerCase();
    if (n.includes('arroz')) return '🍚';
    if (n.includes('aceite')) return '🫒';
    if (n.includes('papel')) return '🧻';
    if (n.includes('detergente') || n.includes('lejía') || n.includes('jabón')) return '🧴';
    if (n.includes('azúcar') || n.includes('sal')) return '🧂';
    if (n.includes('pollo')) return '🍗';
    if (n.includes('pescado')) return '🐟';
    if (n.includes('tomate')) return '🍅';
    if (c.includes('menestra')) return '🫘';
    if (c.includes('limpieza')) return '🧽';
    if (c.includes('verdura') || c.includes('fruta')) return '🥕';
    return '📦';
  }

  movimiento(r: ReporteDespensaListDTO): string {
    return r.tipo === 'SE_ACABO' ? `${r.usuarioApodo} marcó "se acabó"` : r.tipo === 'QUEDA_POCO' ? `${r.usuarioApodo} marcó "queda poco"` : `${r.usuarioApodo} · ${r.tipo}`;
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
