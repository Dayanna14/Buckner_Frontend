import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MenuSemanalDTO } from '../../../models/MenuSemanalDTO';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Entregadineroservice } from '../../../services/entregadineroservice';
import { Turnosservice } from '../../../services/turnosservice';
import { Productoservice } from '../../../services/productoservice';
import { Usersservice } from '../../../services/usersservice';
import { lunesDe } from '../cocina-util';
import { NOMBRE_ACTIVIDAD } from '../../usuarioscomponent/usuarias-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Cocina y compras de la administración (mockup «Admin · Cocina y compras»)
@Component({
  selector: 'app-cocinaresumen',
  imports: [Mascotacomponent, CurrencyPipe, RouterLink, MatIconModule],
  templateUrl: './cocinaresumen.html',
  styleUrl: './cocinaresumen.css',
})
export class Cocinaresumencomponent implements OnInit {
  porAprobar: MenuSemanalDTO[] = [];
  menuSemana: MenuSemanalDTO | null = null;
  entregado: number = 0;
  gastado: number = 0;
  vueltos: number = 0;
  porVolver: number = 0;
  boletas: number = 0;
  turnos: TurnoDTO[] = [];
  faltan: ProductoListDTO[] = [];
  usuarias: UsersListDTO[] = [];
  cargando: boolean = true;
  readonly nombreAct = NOMBRE_ACTIVIDAD;
  readonly lunes = lunesDe();
  readonly domingo = this.sumar(this.lunes, 6);

  constructor(
    private mS: Menussemanalesservice,
    private cS: Comprobanteservice,
    private dS: Entregadineroservice,
    private tS: Turnosservice,
    private pS: Productoservice,
    private uS: Usersservice,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const enSemana = (f: string) => (f ?? '').slice(0, 10) >= this.lunes && (f ?? '').slice(0, 10) <= this.domingo;
    forkJoin({
      menus: this.mS.list().pipe(catchError(() => of([] as MenuSemanalDTO[]))),
      boletas: this.cS.list().pipe(catchError(() => of([]))),
      vueltos: this.cS.vueltosPendientes().pipe(catchError(() => of([]))),
      dinero: this.dS.list().pipe(catchError(() => of([]))),
      turnos: this.tS.listarPorFechas(this.lunes, this.domingo).pipe(catchError(() => of([] as TurnoDTO[]))),
      faltan: this.pS.porAcabarse().pipe(catchError(() => of([] as ProductoListDTO[]))),
      usuarias: this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))),
    }).subscribe((r) => {
      this.porAprobar = r.menus.filter((m) => m.estado === 'PROPUESTO');
      this.menuSemana = r.menus.find((m) => m.fechaInicio <= this.domingo && m.fechaFin >= this.lunes && m.estado !== 'BORRADOR') ?? null;
      const b = r.boletas.filter((x) => enSemana(x.fecha));
      this.boletas = b.length;
      this.gastado = b.reduce((s, x) => s + Number(x.total), 0);
      // Lo que falta que vuelva: en cada boleta, lo recibido menos lo gastado, si aún no se registró el vuelto.
      // Una compra suelta (sin dinero entregado) no suma.
      this.porVolver = b.filter((x) => x.vueltoRecibido == null)
        .reduce((s, x) => s + Math.max(0, Number(x.montoRecibido ?? 0) - Number(x.total)), 0);
      this.entregado = r.dinero.filter((x) => enSemana(x.fecha)).reduce((s, x) => s + Number(x.monto), 0);
      this.vueltos = r.vueltos.length;
      this.turnos = r.turnos.filter((t) => t.tipoActividad !== 'LIMPIEZA').sort((a, b) => a.tipoActividad.localeCompare(b.tipoActividad) || a.fechaProgramada.localeCompare(b.fechaProgramada)).slice(0, 6);
      this.faltan = r.faltan.slice(0, 4);
      this.usuarias = r.usuarias;
      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  apodo(id: number | null): string {
    const u = this.usuarias.find((x) => x.id === id);
    return u ? u.apodo || u.username : '—';
  }

  dia(f: string): string {
    return new Date(f.slice(0, 10) + 'T00:00:00').toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  get estadoMenu(): { texto: string; color: string } {
    const e = this.menuSemana?.estado;
    if (e === 'PUBLICADO') return { texto: 'Publicado', color: 'verde' };
    if (e === 'APROBADO') return { texto: 'Aprobado', color: 'verde' };
    if (e === 'PROPUESTO') return { texto: 'Por aprobar', color: 'amarillo' };
    return { texto: 'Sin menú', color: 'rojo' };
  }

  private sumar(f: string, dias: number): string {
    const d = new Date(f + 'T00:00:00'); d.setDate(d.getDate() + dias);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
