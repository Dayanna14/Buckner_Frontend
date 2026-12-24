import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Turnosservice } from '../../../services/turnosservice';
import { Usersservice } from '../../../services/usersservice';
import { Automatizacionservice } from '../../../services/automatizacionservice';
import { Ui } from '../../../services/uiservice';
import { aISO, fotosDe } from '../limpieza-util';
import { NOMBRE_ACTIVIDAD } from '../../usuarioscomponent/usuarias-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

interface Dia { fecha: string; turnos: TurnoDTO[]; }

// Turnos de la casa (mockup «Admin · Turnos de la casa»): cocina, compras y basura semana a semana
@Component({
  selector: 'app-turnoscasa',
  imports: [Mascotacomponent, RouterLink, MatIconModule],
  templateUrl: './turnoscasa.html',
  styleUrl: './turnoscasa.css',
})
export class Turnoscasacomponent implements OnInit {
  lunes: Date = this.lunesDe(new Date());
  dias: Dia[] = [];
  // Basura y compras son de toda la semana (lunes a domingo); se guardan con la fecha del domingo
  semanales: TurnoDTO[] = [];
  usuarias: UsersListDTO[] = [];
  filtro: string = 'TODOS';
  cargando: boolean = true;
  generando: boolean = false;
  readonly nombreAct = NOMBRE_ACTIVIDAD;
  readonly fotosDe = fotosDe;
  readonly filtros = ['TODOS', 'COCINA', 'COMPRAS', 'BASURA'];

  readonly hoy: string = new Date().toLocaleDateString('en-CA');

  // RF-106: registrar el cumplimiento del turno
  cumplido(t: TurnoDTO): void {
    this.tS.update({ ...t, estado: 'CUMPLIDO' }).subscribe({
      next: () => { t.estado = 'CUMPLIDO'; this.ui.exito(`Turno de ${this.apodo(t.idUsuario)} cumplido`); this.cdr.detectChanges(); },
      error: (e) => this.ui.error(e?.error?.message ?? 'No se pudo marcar'),
    });
  }

  constructor(
    private tS: Turnosservice,
    private uS: Usersservice,
    private aS: Automatizacionservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))).subscribe((u) => { this.usuarias = u; this.listar(); });
  }

  listar(): void {
    this.cargando = true;
    const fin = new Date(this.lunes); fin.setDate(fin.getDate() + 6);
    this.tS.listarPorFechas(aISO(this.lunes), aISO(fin)).pipe(catchError(() => of([] as TurnoDTO[]))).subscribe((t) => {
      const casa = t.filter((x) => x.tipoActividad !== 'LIMPIEZA' && (this.filtro === 'TODOS' || x.tipoActividad === this.filtro));
      this.dias = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(this.lunes); d.setDate(d.getDate() + i);
        const f = aISO(d);
        return { fecha: f, turnos: casa.filter((x) => x.tipoActividad === 'COCINA' && x.fechaProgramada.slice(0, 10) === f) };
      });
      this.semanales = casa.filter((x) => x.tipoActividad === 'BASURA' || x.tipoActividad === 'COMPRAS')
        .sort((a, b) => a.tipoActividad.localeCompare(b.tipoActividad) || this.apodo(a.idUsuario).localeCompare(this.apodo(b.idUsuario)));
      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  mover(semanas: number): void {
    const d = new Date(this.lunes); d.setDate(d.getDate() + semanas * 7);
    this.lunes = d;
    this.listar();
  }

  filtrar(f: string): void {
    this.filtro = f;
    this.listar();
  }

  // Un turno semanal se puede marcar cumplido desde el lunes de su semana
  puedeCumplir(t: TurnoDTO): boolean {
    if (t.tipoActividad === 'COCINA') return t.fechaProgramada.slice(0, 10) <= this.hoy;
    return aISO(this.lunes) <= this.hoy || t.fechaProgramada.slice(0, 10) <= this.hoy;
  }

  get hayCocina(): boolean {
    return this.dias.some((d) => d.turnos.length);
  }

  get vacia(): boolean {
    return !this.semanales.length && this.dias.every((d) => !d.turnos.length);
  }

  get titulo(): string {
    const fin = new Date(this.lunes); fin.setDate(fin.getDate() + 6);
    const f = (d: Date) => d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    return `${f(this.lunes)} al ${f(fin)}`;
  }

  nombreDia(f: string): string {
    return new Date(f + 'T00:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' });
  }

  apodo(id: number | null): string {
    const u = this.usuarias.find((x) => x.id === id);
    return u ? u.apodo || u.username : '—';
  }

  // La app los genera sola cada lunes; aquí se puede adelantar
  generar(): void {
    this.generando = true;
    forkJoin([this.aS.rotacionSemanal('BASURA', aISO(this.lunes)), this.aS.rotacionSemanal('COMPRAS', aISO(this.lunes)), this.aS.rotacionSemanal('COCINA', aISO(this.lunes))]).subscribe({
      next: ([, , cocina]) => {
        this.generando = false;
        // Sin una semana anterior de cocina, el backend explica qué falta
        if (cocina.some((x) => x.startsWith('No '))) this.ui.info(cocina.join(' '));
        else this.ui.exito('Turnos de la semana generados');
        this.listar();
      },
      error: (e) => { this.generando = false; this.ui.error(e?.error?.message ?? 'No se pudieron generar'); this.cdr.detectChanges(); },
    });
  }

  private lunesDe(d: Date): Date {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
}
