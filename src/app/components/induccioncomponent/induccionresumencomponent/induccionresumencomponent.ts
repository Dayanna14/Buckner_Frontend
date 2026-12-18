import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Pestanascomponent, PESTANAS_INDUCCION } from '../../../shared/pestanas/pestanas';
import { Usersservice } from '../../../services/usersservice';
import { Seguimientoservice } from '../../../services/seguimientoservice';
import { Egresoservice } from '../../../services/egresoservice';
import { Roleservice } from '../../../services/roleservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { SeguimientoInduccionDTO } from '../../../models/SeguimientoInduccionDTO';
import { EgresoDTO } from '../../../models/EgresoDTO';
import { PASOS_INDUCCION, fechaCorta, iniciales, textoError } from '../../../shared/usuarias-util';
import { chipEgreso } from '../egresos-reglas';

// Mockup 04_admin_12: Inducción y egresos (resumen)
@Component({
  selector: 'app-induccionresumencomponent',
  imports: [RouterLink, MatIconModule, MatSnackBarModule, Pestanascomponent],
  templateUrl: './induccionresumencomponent.html',
  styleUrls: ['../../../shared/modulo.css', './induccionresumencomponent.css'],
})
export class Induccionresumencomponent implements OnInit {
  private readonly uS = inject(Usersservice);
  private readonly sS = inject(Seguimientoservice);
  private readonly eS = inject(Egresoservice);
  private readonly rS = inject(Roleservice);
  private readonly snack = inject(MatSnackBar);

  readonly pestanas = PESTANAS_INDUCCION;
  readonly pasos = PASOS_INDUCCION.length;
  readonly fechaCorta = fechaCorta;
  readonly iniciales = iniciales;
  readonly chip = chipEgreso;

  cargando = signal(true);
  usuarias = signal<UsersListDTO[]>([]);
  seguimientos = signal<SeguimientoInduccionDTO[]>([]);
  egresos = signal<EgresoDTO[]>([]);

  // Usuarias activas con la inducción sin terminar, con cuántas actividades llevan
  readonly nuevas = computed(() => this.usuarias()
    .filter((u) => u.enabled && !u.induccionCompleta && !this.esAdmin(u))
    .map((u) => ({ u, hechas: Math.min(this.pasos, this.seguimientos().filter((s) => s.idUsuario === u.id).length) }))
    .sort((a, b) => (b.u.fechaIngreso ?? '').localeCompare(a.u.fechaIngreso ?? '')));
  readonly ultimas = computed(() => [...this.seguimientos()].sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')).slice(0, 4));
  readonly listaEgresos = computed(() => {
    const orden: Record<string, number> = { CONFIRMADO: 0, PROGRAMADO: 1, EJECUTADO: 2 };
    return [...this.egresos()].sort((a, b) => (orden[a.estado] ?? 3) - (orden[b.estado] ?? 3) || (a.fechaProgramada ?? '').localeCompare(b.fechaProgramada ?? '')).slice(0, 6);
  });
  readonly cuenta = computed(() => ({
    PROGRAMADO: this.egresos().filter((e) => e.estado === 'PROGRAMADO').length,
    CONFIRMADO: this.egresos().filter((e) => e.estado === 'CONFIRMADO').length,
    EJECUTADO: this.egresos().filter((e) => e.estado === 'EJECUTADO').length,
  }));

  private admins = new Set<number>();

  ngOnInit(): void {
    forkJoin({
      usuarias: this.uS.list(),
      seguimientos: this.sS.list().pipe(catchError(() => of([]))),
      egresos: this.eS.list().pipe(catchError(() => of([]))),
      roles: this.rS.list().pipe(catchError(() => of([]))),
    }).subscribe({
      next: (r) => {
        this.admins = new Set(r.roles.filter((x) => x.rol === 'ADMIN').map((x) => x.userId));
        this.usuarias.set(r.usuarias);
        this.seguimientos.set(r.seguimientos);
        this.egresos.set(r.egresos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.snack.open(textoError(err, 'No se pudo cargar.'), 'Cerrar', { duration: 4500, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-error'] });
      },
    });
  }

  // La administrativa no es beneficiaria: no pasa inducción
  private esAdmin(u: UsersListDTO): boolean {
    return this.admins.has(u.id);
  }

  textoEgreso(e: EgresoDTO): string {
    if (e.estado === 'EJECUTADO') return `Efectivo ${fechaCorta(e.fechaEfectiva ?? e.fechaProgramada)}`;
    return `Programado ${fechaCorta(e.fechaProgramada)}`;
  }
}
