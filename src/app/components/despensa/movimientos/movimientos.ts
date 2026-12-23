import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Pestanascomponent, PESTANAS_DESPENSA } from '../../pestanascomponent/pestanascomponent';
import { Productosservice } from '../../../services/productosservice';
import { Movimientosservice } from '../../../services/movimientosservice';
import { Reportesdespensaservice } from '../../../services/reportesdespensaservice';
import { Usersservice } from '../../../services/usersservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Loginservice } from '../../../services/loginservice';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { MovimientoInventarioDTO } from '../../../models/MovimientoInventarioDTO';
import { ReporteDespensaDTO } from '../../../models/ReporteDespensaDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { TIPOS_MOVIMIENTO, cant, diaMes, reporteResuelto, tipoMov, tipoRep } from '../../cocina/cocina-util';
import { textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Mockup 03_delegada_07: Movimientos de inventario y reportes de despensa
@Component({
  selector: 'app-movimientos',
  imports: [Mascotacomponent, FormsModule, MatIconModule, MatTooltipModule, Pestanascomponent],
  templateUrl: './movimientos.html',
  styleUrl: './movimientos.css',
})
export class Movimientoscomponent implements OnInit {
  private readonly pS = inject(Productosservice);
  private readonly mS = inject(Movimientosservice);
  private readonly rS = inject(Reportesdespensaservice);
  private readonly uS = inject(Usersservice);
  private readonly nS = inject(Notificacionesservice);
  private readonly ui = inject(Ui);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
  readonly pestanas = PESTANAS_DESPENSA;
  readonly tipos = TIPOS_MOVIMIENTO;
  readonly tipoMov = tipoMov;
  readonly tipoRep = tipoRep;
  readonly cant = cant;
  readonly fecha = diaMes;

  cargando = signal(true);
  productos = signal<ProductoDTO[]>([]);
  movimientos = signal<MovimientoInventarioDTO[]>([]);
  reportes = signal<ReporteDespensaDTO[]>([]);
  usuarias: UsersListDTO[] = [];
  pagina = signal(0);
  readonly porPagina = 8;

  // Formulario
  tipo = signal('INGRESO');
  idProducto: number | null = null;
  cantidad: number | null = null;
  observacion = '';
  errores: Record<string, string> = {};
  guardando = signal(false);

  readonly activos = computed(() => this.productos().filter((p) => p.activo).sort((a, b) => a.nombre.localeCompare(b.nombre)));
  // Un reporte se da por resuelto si después llegó un INGRESO de ese producto
  readonly reportesVista = computed(() => this.reportes().map((r) => ({
    r, resuelto: reporteResuelto(r, this.movimientos()),
  })).sort((a, b) => Number(a.resuelto) - Number(b.resuelto) || b.r.fecha.localeCompare(a.r.fecha)).slice(0, 8));
  readonly pendientes = computed(() => this.reportesVista().filter((x) => !x.resuelto).length);
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.movimientos().length / this.porPagina)));
  readonly enPagina = computed(() => this.movimientos().slice(this.pagina() * this.porPagina, (this.pagina() + 1) * this.porPagina));
  readonly paginas = computed(() => Array.from({ length: this.totalPaginas() }, (_, i) => i));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    forkJoin({ p: this.pS.list(), m: this.mS.list(), r: this.rS.list(), u: this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))) }).subscribe({
      next: ({ p, m, r, u }) => {
        this.productos.set(p);
        this.movimientos.set(m.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '') || (b.idMovimiento ?? 0) - (a.idMovimiento ?? 0)));
        this.reportes.set(r);
        this.usuarias = u;
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los movimientos.')); },
    });
  }

  producto(id: number | null): ProductoDTO | undefined {
    return this.productos().find((p) => p.idProducto === id);
  }

  signo(m: MovimientoInventarioDTO): string {
    return m.tipo === 'INGRESO' ? '+' : m.tipo === 'SALIDA' ? '−' : '=';
  }

  ayudaTipo(): string {
    const p = this.producto(this.idProducto);
    const hay = p ? ` Ahora hay ${cant(p.stockEstimado, p.unidad)}.` : '';
    if (this.tipo() === 'INGRESO') return 'Lo que entra: compras o donaciones.' + hay;
    if (this.tipo() === 'SALIDA') return 'Lo que se usó, se botó o se regaló.' + hay;
    return 'Escribe cuánto hay de verdad: reemplaza el stock.' + hay;
  }

  // "Registrar ingreso" desde un reporte de la casa
  desdeReporte(r: ReporteDespensaDTO): void {
    this.tipo.set('INGRESO');
    this.idProducto = r.idProducto;
    this.cantidad = null;
    this.observacion = `Reposición por reporte de ${r.apodoUsuario ?? 'una usuaria'} (${tipoRep(r.tipo).texto.toLowerCase()}).`;
    this.errores = {};
    document.getElementById('mv-cant')?.focus();
  }

  guardar(): void {
    const e: Record<string, string> = {};
    const p = this.producto(this.idProducto);
    const c = Number(this.cantidad);
    if (!p) e['producto'] = 'Elige el producto.';
    if (this.cantidad == null || (this.cantidad as any) === '' || !(c > 0)) e['cantidad'] = 'La cantidad debe ser mayor que 0.';
    else if (p && this.tipo() === 'SALIDA' && c > Number(p.stockEstimado)) e['cantidad'] = `Solo hay ${cant(p.stockEstimado, p.unidad)}.`;
    if (this.observacion.length > 300) e['observacion'] = 'Máximo 300 caracteres.';
    this.errores = e;
    const yo = yoDe(this.usuarias);
    if (Object.keys(e).length || !p) return;
    if (!yo) { this.ui.error('No se encontró tu usuaria. Vuelve a iniciar sesión.'); return; }
    this.guardando.set(true);
    this.mS.insert({ idMovimiento: null, idProducto: p.idProducto, tipo: this.tipo(), cantidad: c, fecha: null, idUsuario: yo.id, apodoUsuario: null, observacion: this.observacion.trim() || null }).subscribe({
      next: () => {
        this.guardando.set(false);
        const antes = Number(p.stockEstimado);
        const ahora = this.tipo() === 'INGRESO' ? antes + c : this.tipo() === 'SALIDA' ? antes - c : c;
        this.ui.exito(`${tipoMov(this.tipo()).texto} de ${p.nombre} guardado. Ahora hay ${cant(ahora, p.unidad)}.`);
        this.cantidad = null;
        this.observacion = '';
        this.pagina.set(0);
        window.dispatchEvent(new Event('rb-contar'));
        this.cargar();
      },
      error: (err) => { this.guardando.set(false); this.ui.error(textoError(err, 'No se pudo guardar el movimiento.')); },
    });
  }

  eliminarReporte(r: ReporteDespensaDTO): void {
    this.ui.confirmar({ titulo: '¿Borrar este reporte?', detalle: `El aviso de ${r.apodoUsuario ?? 'la usuaria'} sobre ${r.nombreProducto} se borra del historial.`, boton: 'Sí, borrar', peligro: true }).subscribe((si) => {
      if (!si) return;
      this.rS.delete(r.idReporte!).subscribe({
        next: () => { this.ui.exito('Reporte borrado.'); this.cargar(); },
        error: (e) => this.ui.error(textoError(e, 'No se pudo borrar.')),
      });
    });
  }

  avisarResuelto(r: ReporteDespensaDTO): void {
    this.nS.avisar(r.idUsuario, 'DESPENSA', `Gracias por avisar: ya se repuso ${r.nombreProducto}.`, r.idReporte).subscribe();
    this.ui.exito(`Se le avisó a ${r.apodoUsuario ?? 'la usuaria'}.`);
  }
}
