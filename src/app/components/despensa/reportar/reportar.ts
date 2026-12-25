import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Productosservice } from '../../../services/productosservice';
import { Reportesdespensaservice } from '../../../services/reportesdespensaservice';
import { Movimientosservice } from '../../../services/movimientosservice';
import { Usersservice } from '../../../services/usersservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { ReporteDespensaDTO } from '../../../models/ReporteDespensaDTO';
import { MovimientoInventarioDTO } from '../../../models/MovimientoInventarioDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { TIPOS_REPORTE, diaMes, porAgotarse, reporteResuelto, tipoRep } from '../../cocina/cocina-util';
import { Roleservice } from '../../../services/roleservice';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { conRoles, hoyISO, textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Mockup 02_usuaria_10: Reportar despensa (avisarle a la delegada que algo se acabó)
const sinTildes = (s: string) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

@Component({
  selector: 'app-reportar',
  imports: [Mascotacomponent, FormsModule, MatIconModule],
  templateUrl: './reportar.html',
  styleUrl: './reportar.css',
})
export class Reportarcomponent implements OnInit {
  private readonly pS = inject(Productosservice);
  private readonly rS = inject(Reportesdespensaservice);
  private readonly mS = inject(Movimientosservice);
  private readonly uS = inject(Usersservice);
  private readonly roS = inject(Roleservice);
  private readonly nS = inject(Notificacionesservice);
  private readonly ui = inject(Ui);
  readonly tipos = TIPOS_REPORTE;
  readonly tipoRep = tipoRep;
  readonly fecha = diaMes;

  cargando = signal(true);
  productos = signal<ProductoDTO[]>([]);
  reportes = signal<ReporteDespensaDTO[]>([]);
  movimientos = signal<MovimientoInventarioDTO[]>([]);
  usuarias = signal<UsersListDTO[]>([]);
  tipo = signal('AGOTADO');
  texto = '';
  error = signal<string | null>(null);
  enviando = signal(false);

  readonly yo = computed(() => yoDe(this.usuarias()));
  readonly activos = computed(() => this.productos().filter((p) => p.activo).sort((a, b) => a.nombre.localeCompare(b.nombre)));
  // Sugerencias: lo que coincide con lo que escribe; si no escribió nada, lo que se está acabando primero
  sugerencias(): ProductoDTO[] {
    const q = sinTildes(this.texto);
    const lista = q
      ? this.activos().filter((p) => sinTildes(p.nombre).includes(q))
      : this.activos().filter((p) => porAgotarse(p)).sort((a, b) => a.stockEstimado - b.stockEstimado || a.nombre.localeCompare(b.nombre));
    return lista.slice(0, 4);
  }
  readonly mios = computed(() => this.reportes().filter((r) => r.idUsuario === this.yo()?.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.idReporte ?? 0) - (a.idReporte ?? 0)).slice(0, 10));

  ngOnInit(): void {
    forkJoin({
      p: this.pS.list(), r: this.rS.list(), u: this.uS.list(), ro: this.roS.list().pipe(catchError(() => of([] as RoleListDTO[]))),
      m: this.mS.list().pipe(catchError(() => of([] as MovimientoInventarioDTO[]))),
    }).subscribe({
      next: ({ p, r, u, ro, m }) => { this.productos.set(p); this.reportes.set(r); this.usuarias.set(conRoles(u, ro)); this.movimientos.set(m); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar la despensa.')); },
    });
  }

  resuelto(r: ReporteDespensaDTO): boolean {
    return reporteResuelto(r, this.movimientos());
  }

  elegir(p: ProductoDTO): void {
    this.texto = p.nombre;
    this.error.set(null);
  }

  enviar(): void {
    const n = sinTildes(this.texto);
    // Acepta el nombre sin tildes ni mayúsculas, o el único producto que coincide con lo escrito
    const parecidos = n ? this.activos().filter((x) => sinTildes(x.nombre).includes(n)) : [];
    const p = this.activos().find((x) => sinTildes(x.nombre) === n) ?? (parecidos.length === 1 ? parecidos[0] : undefined);
    const yo = this.yo();
    if (!n) { this.error.set('Escribe o elige el producto.'); return; }
    if (!p) { this.error.set('Ese producto no está en la despensa. Elige uno de la lista.'); return; }
    if (!yo) { this.ui.error('No se encontró tu usuaria. Vuelve a iniciar sesión.'); return; }
    const hoy = hoyISO();
    if (this.reportes().some((r) => r.idUsuario === yo.id && r.idProducto === p.idProducto && r.fecha === hoy && r.tipo === this.tipo())) {
      this.error.set('Ya enviaste este mismo reporte hoy.');
      return;
    }
    this.error.set(null);
    this.enviando.set(true);
    this.rS.insert({ idReporte: null, fecha: hoy, tipo: this.tipo(), idProducto: p.idProducto, idUsuario: yo.id, nombreProducto: null, apodoUsuario: null }).subscribe({
      next: (g) => {
        this.enviando.set(false);
        this.reportes.update((l) => [...l, g]);
        // Le llega a la delegada (y al administrativo) en sus notificaciones
        const destino = this.usuarias().filter((u) => u.enabled && u.id !== yo.id && (u.roles ?? []).some((r) => r === 'DELEGADA' || r === 'ADMIN')).map((u) => u.id);
        this.nS.avisarVarias(destino, 'DESPENSA', `${yo.apodo} reportó: ${p.nombre} · ${tipoRep(this.tipo()).texto.toLowerCase()}.${this.tipo() !== 'AGOTADO' || p.compra === 'OCASION' ? '' : p.compra === 'MAKRO' ? ' Está en la lista de Makro; si urge, decide si se compra antes.' : ' Ya está en la lista de la semana.'}`, g.idReporte).subscribe();
        this.texto = '';
        this.ui.exito(g.tipo === 'AGOTADO' ? p.compra === 'MAKRO' ? `${p.nombre} entró a la lista de Makro. Ya le avisamos a la administración.` : p.compra === 'OCASION' ? 'Reporte enviado.' : `${p.nombre} ya está en la lista de la semana` : 'Reporte enviado. La delegada ya lo puede ver.');
      },
      error: (e) => { this.enviando.set(false); this.ui.error(textoError(e, 'No se pudo enviar el reporte.')); },
    });
  }
}
