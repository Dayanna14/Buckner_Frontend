import { Component, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable, catchError, forkJoin, of, switchMap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Productosservice } from '../../../services/productosservice';
import { Movimientosservice } from '../../../services/movimientosservice';
import { Reportesdespensaservice } from '../../../services/reportesdespensaservice';
import { Inventariosservice } from '../../../services/inventariosservice';
import { Inventariodetalleservice } from '../../../services/inventariodetalleservice';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { MovimientoInventarioDTO } from '../../../models/MovimientoInventarioDTO';
import { ReporteDespensaDTO } from '../../../models/ReporteDespensaDTO';
import { InventarioMensualDTO } from '../../../models/InventarioMensualDTO';
import { InventarioDetalleDTO } from '../../../models/InventarioDetalleDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { cant, num, porAgotarse } from '../../cocina/cocina-util';
import { mesISO, nombreMes, fechaLarga } from '../../limpieza/limpieza-util';
import { hoyISO, textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

interface FilaInv { p: ProductoDTO; inicial: number; usado: number; queda: number; bajo: boolean }
interface FilaConteo { p: ProductoDTO; contado: number | null; detalle: InventarioDetalleDTO | null }

// Mockup 03_delegada_06: Inventario del mes (cuánto hay, qué se usó y qué se está acabando) + conteo mensual
@Component({
  selector: 'app-inventario',
  imports: [Mascotacomponent, RouterLink, FormsModule, MatIconModule, MatTooltipModule, MatDialogModule],
  templateUrl: './inventario.html',
  styleUrl: './inventario.css',
})
export class Inventariocomponent implements OnInit {
  private readonly pS = inject(Productosservice);
  private readonly mS = inject(Movimientosservice);
  private readonly rS = inject(Reportesdespensaservice);
  private readonly iS = inject(Inventariosservice);
  private readonly dS = inject(Inventariodetalleservice);
  private readonly uS = inject(Usersservice);
  private readonly dialog = inject(MatDialog);
  private readonly ui = inject(Ui);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
  readonly num = num;
  readonly cant = cant;
  readonly fechaLarga = fechaLarga;
  readonly mes = mesISO();
  readonly nombreMes = nombreMes(this.mes).split(' ')[0].toLowerCase();
  @ViewChild('dlgConteo') dlgConteo!: TemplateRef<any>;

  cargando = signal(true);
  productos = signal<ProductoDTO[]>([]);
  movimientos = signal<MovimientoInventarioDTO[]>([]);
  reportes = signal<ReporteDespensaDTO[]>([]);
  conteo = signal<InventarioMensualDTO | null>(null);
  detalles = signal<InventarioDetalleDTO[]>([]);
  usuarias: UsersListDTO[] = [];
  filtro = signal<string>(''); // '' todos · categoría · '__bajo'
  guardando = signal(false);

  readonly activos = computed(() => this.productos().filter((p) => p.activo));
  readonly movMes = computed(() => this.movimientos().filter((m) => (m.fecha ?? '').startsWith(this.mes)));
  readonly repMes = computed(() => this.reportes().filter((r) => r.fecha.startsWith(this.mes)));
  readonly categorias = computed(() => [...new Set(this.activos().map((p) => p.categoria))].sort());
  readonly filas = computed<FilaInv[]>(() => this.activos().map((p) => {
    const usado = this.movMes().filter((m) => m.idProducto === p.idProducto && m.tipo === 'SALIDA').reduce((s, m) => s + Number(m.cantidad), 0);
    const queda = Number(p.stockEstimado ?? 0);
    return { p, usado, queda, inicial: queda + usado, bajo: porAgotarse(p) };
  }).sort((a, b) => Number(b.bajo) - Number(a.bajo) || a.p.nombre.localeCompare(b.p.nombre)));
  readonly bajos = computed(() => this.filas().filter((f) => f.bajo).length);
  readonly visibles = computed(() => {
    const f = this.filtro();
    return this.filas().filter((x) => !f || (f === '__bajo' ? x.bajo : x.p.categoria === f));
  });
  readonly contados = computed(() => this.detalles().length);

  // Conteo en el diálogo
  filasConteo: FilaConteo[] = [];
  errorConteo = signal<string | null>(null);
  private ref: MatDialogRef<any> | null = null;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    forkJoin({
      p: this.pS.list(), m: this.mS.list(), r: this.rS.list(),
      i: this.iS.listarPorMes(this.mes).pipe(catchError(() => of([] as InventarioMensualDTO[]))),
      u: this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))),
    }).subscribe({
      next: ({ p, m, r, i, u }) => {
        this.productos.set(p);
        this.movimientos.set(m);
        this.reportes.set(r);
        this.usuarias = u;
        const c = i[0] ?? null;
        this.conteo.set(c);
        if (c) this.dS.listarPorInventario(c.idInventario!).subscribe((d) => this.detalles.set(d));
        else this.detalles.set([]);
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar el inventario.')); },
    });
  }

  ancho(f: FilaInv): number {
    return f.inicial > 0 ? Math.max(4, Math.round((f.queda / f.inicial) * 100)) : 0;
  }

  // ===== Conteo mensual =====
  empezarConteo(): void {
    const yo = yoDe(this.usuarias);
    if (!yo) { this.ui.error('No se encontró tu usuaria. Vuelve a iniciar sesión.'); return; }
    this.iS.insert({ idInventario: null, mes: this.mes, fechaConteo: hoyISO(), estado: 'ABIERTO', idRegistradoPor: yo.id, apodoRegistradoPor: null }).subscribe({
      next: (c) => { this.conteo.set(c); this.detalles.set([]); this.abrirConteo(); },
      error: (e) => this.ui.error(textoError(e, 'No se pudo empezar el conteo.')),
    });
  }

  abrirConteo(): void {
    const ds = this.detalles();
    this.filasConteo = this.activos().slice().sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre)).map((p) => {
      const d = ds.find((x) => x.idProducto === p.idProducto) ?? null;
      return { p, detalle: d, contado: d ? Number(d.cantidadContada) : null };
    });
    this.errorConteo.set(null);
    this.ref = this.dialog.open(this.dlgConteo, { width: '720px', maxWidth: '96vw', maxHeight: '92vh', panelClass: 'dlg-rb' });
  }

  diferencia(f: FilaConteo): number | null {
    return f.contado == null || (f.contado as any) === '' ? null : Number(f.contado) - Number(f.p.stockEstimado);
  }

  guardarConteo(): void {
    const c = this.conteo();
    const yo = yoDe(this.usuarias);
    if (!c || !yo) return;
    const cambios = this.filasConteo.filter((f) => f.contado != null && (f.contado as any) !== '' && (!f.detalle || Number(f.detalle.cantidadContada) !== Number(f.contado)));
    if (cambios.some((f) => Number(f.contado) < 0)) { this.errorConteo.set('Las cantidades no pueden ser negativas.'); return; }
    if (!cambios.length) { this.errorConteo.set('Escribe lo contado de al menos un producto.'); return; }
    this.guardando.set(true);
    const pasos: Observable<unknown>[] = cambios.map((f) => {
      const contado = Number(f.contado), stock = Number(f.p.stockEstimado);
      const det: InventarioDetalleDTO = { idDetalle: f.detalle?.idDetalle ?? null, idInventario: c.idInventario, idProducto: f.p.idProducto, cantidadEstimada: stock, cantidadContada: contado, diferencia: null };
      const guardarDet = f.detalle ? this.dS.update(det) : this.dS.insert(det);
      // El stock se corrige con un movimiento: AJUSTE deja el stock en lo contado (si es 0, se registra la salida de todo)
      const mov: MovimientoInventarioDTO | null = contado === stock ? null : {
        idMovimiento: null, idProducto: f.p.idProducto, tipo: contado > 0 ? 'AJUSTE' : 'SALIDA', cantidad: contado > 0 ? contado : stock,
        fecha: null, idUsuario: yo.id, apodoUsuario: null, observacion: `Conteo de ${this.nombreMes}: había ${num(stock)}, se contó ${num(contado)}.`,
      };
      return guardarDet.pipe(switchMap(() => (mov ? this.mS.insert(mov) : of(null))));
    });
    forkJoin(pasos).subscribe({
      next: () => {
        this.guardando.set(false);
        this.ref?.close();
        const dif = cambios.filter((f) => Number(f.contado) !== Number(f.p.stockEstimado)).length;
        this.ui.exito(`Conteo guardado: ${cambios.length} producto(s)${dif ? `, ${dif} con diferencia (stock corregido)` : ''}.`);
        this.cargar();
      },
      error: (e) => { this.guardando.set(false); this.errorConteo.set(textoError(e, 'No se pudo guardar todo el conteo. Revisa y vuelve a intentar.')); this.cargar(); },
    });
  }

  cerrarConteo(): void {
    const c = this.conteo();
    if (!c) return;
    const faltan = this.activos().length - this.contados();
    this.ui.confirmar({
      titulo: '¿Cerrar el conteo?',
      detalle: (faltan > 0 ? `Faltan contar ${faltan} producto(s). ` : '') + 'Un conteo cerrado ya no se puede modificar.',
      boton: 'Sí, cerrar',
    }).subscribe((si) => {
      if (!si) return;
      this.iS.update({ ...c, estado: 'CERRADO' }).subscribe({
        next: (g) => { this.conteo.set(g); this.ui.exito(`Conteo de ${this.nombreMes} cerrado.`); },
        error: (e) => this.ui.error(textoError(e, 'No se pudo cerrar el conteo.')),
      });
    });
  }
}
