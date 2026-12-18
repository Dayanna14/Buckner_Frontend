import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of, switchMap, map } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Excepcionservice } from '../../../services/excepcionservice';
import { Turnosservice } from '../../../services/turnosservice';
import { Usersservice } from '../../../services/usersservice';
import { Participacionservice } from '../../../services/participacionservice';
import { Loginservice } from '../../../services/loginservice';
import { ExcepcionTurnoDTO } from '../../../models/ExcepcionTurnoDTO';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { ParticipacionActividadDTO } from '../../../models/ParticipacionActividadDTO';
import { apodoDe, hoyISO, iniciales, textoError, yoDe } from '../../../shared/usuarias-util';
import { TIPOS_TURNO, chipExcepcion, fechaLarga, deISO, ahoraLocal } from '../../../shared/limpieza-util';
import { pasarTurnoA, titularDe } from '../turnos.config';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Ui } from '../../../shared/ui';

const MOTIVOS = ['Salud', 'Viaje', 'Estudios', 'Otro'];

// Mockup 03_delegada_09: Cambios de turno (la delegada o la administrativa los registra y decide)
@Component({
  selector: 'app-cambiosturno',
  imports: [FormsModule, MatIconModule],
  templateUrl: './cambiosturno.html',
  styleUrls: ['../../../shared/modulo.css', './cambiosturno.css'],
})
export class Cambiosturnocomponent implements OnInit {
  private readonly xS = inject(Excepcionservice);
  private readonly tS = inject(Turnosservice);
  private readonly uS = inject(Usersservice);
  private readonly pS = inject(Participacionservice);
  private readonly ui = inject(Ui);
  private readonly nS = inject(Notificacionesservice);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
  readonly motivos = MOTIVOS;
  readonly iniciales = iniciales;
  readonly chip = chipExcepcion;
  readonly fechaLarga = fechaLarga;

  cargando = signal(true);
  cambios = signal<ExcepcionTurnoDTO[]>([]);
  turnos = signal<TurnoDTO[]>([]);
  usuarias = signal<UsersListDTO[]>([]);
  part = signal<ParticipacionActividadDTO[]>([]);
  guardando = signal(false);
  error = signal<string | null>(null);

  // Formulario
  idTurno = signal<number | null>(null);
  motivo = signal('Salud');
  idSustituta = signal<number | null>(null);
  detalle = '';

  readonly proximos = computed(() => this.turnos().filter((t) => t.fechaProgramada >= hoyISO() && t.estado === 'PENDIENTE')
    .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada)).slice(0, 60));
  readonly turnoSel = computed(() => this.turnos().find((t) => t.idTurno === this.idTurno()) ?? null);

  // Pueden reemplazar: activas, que participan en esa actividad y no tienen ese mismo turno ese día
  readonly candidatas = computed(() => {
    const t = this.turnoSel();
    if (!t) return [];
    return this.usuarias().filter((u) => u.enabled && u.id !== t.idUsuario
      && (!u.fechaEgreso || t.fechaProgramada < u.fechaEgreso)
      && this.part().some((p) => p.idUsuario === u.id && p.activa && p.tipoActividad === t.tipoActividad)
      && !this.turnos().some((x) => x.idUsuario === u.id && x.tipoActividad === t.tipoActividad && x.fechaProgramada === t.fechaProgramada))
      .sort((a, b) => a.apodo.localeCompare(b.apodo));
  });

  readonly historial = computed(() => [...this.cambios()].sort((a, b) => (b.fechaRegistro ?? '').localeCompare(a.fechaRegistro ?? '')));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    forkJoin({ x: this.xS.list(), t: this.tS.list(), u: this.uS.list(), p: this.pS.list().pipe(catchError(() => of([]))) }).subscribe({
      next: (r) => { this.cambios.set(r.x); this.turnos.set(r.t); this.usuarias.set(r.u); this.part.set(r.p); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los cambios.')); },
    });
  }

  tipo(t: TurnoDTO | undefined | null): string {
    return TIPOS_TURNO.find((x) => x.valor === t?.tipoActividad)?.texto ?? t?.tipoActividad ?? '';
  }

  apodo(id: number | null | undefined): string {
    return apodoDe(this.usuarias(), id);
  }

  // La titular original (si el turno ya pasó a la reemplazante, se lee de sus observaciones)
  titular(c: ExcepcionTurnoDTO): string {
    const t = this.turnoDe(c);
    if (t && c.idSustituta && t.idUsuario === c.idSustituta) return titularDe(t) ?? 'Titular';
    return this.apodo(t?.idUsuario);
  }

  private etiqueta(t: TurnoDTO | undefined): string {
    return t ? `${this.tipo(t).toLowerCase()} del ${this.fechaCorta(t.fechaProgramada)}` : 'un turno';
  }

  turnoDe(c: ExcepcionTurnoDTO): TurnoDTO | undefined {
    return this.turnos().find((t) => t.idTurno === c.idTurno);
  }

  fechaCorta(v: string | undefined): string {
    return v ? deISO(v).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : '';
  }

  // "Le toca devolver el turno el domingo 3 de enero": su siguiente turno del mismo tipo
  devolucion(u: UsersListDTO): string {
    const t = this.turnoSel();
    if (!t) return '';
    const sig = this.turnos().filter((x) => x.idUsuario === u.id && x.tipoActividad === t.tipoActividad && x.fechaProgramada > t.fechaProgramada)
      .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada))[0];
    return sig ? `Su próximo turno de ${this.tipo(t).toLowerCase()} es el ${fechaLarga(sig.fechaProgramada)}` : `No tiene otro turno de ${this.tipo(t).toLowerCase()} programado`;
  }

  elegirTurno(v: string): void {
    this.idTurno.set(v ? Number(v) : null);
    this.idSustituta.set(null);
    this.error.set(null);
  }

  registrar(): void {
    this.error.set(null);
    const t = this.turnoSel();
    const det = this.detalle.trim();
    if (!t) { this.error.set('Elige el turno.'); return; }
    if (!det) { this.error.set('Escribe el detalle del motivo.'); return; }
    const texto = `${this.motivo()}: ${det}`;
    if (texto.length > 300) { this.error.set(`El motivo es muy largo (${texto.length}/300).`); return; }
    if (this.cambios().some((c) => c.idTurno === t.idTurno && c.estado === 'PENDIENTE')) { this.error.set('Ese turno ya tiene un cambio pendiente.'); return; }
    if (t.tipoActividad !== 'LIMPIEZA' && !this.idSustituta()) { this.error.set('Elige quién la reemplaza.'); return; }
    this.guardando.set(true);
    this.xS.insert({ idExcepcion: null, idTurno: t.idTurno, idSustituta: this.idSustituta(), apodoSustituta: null, motivo: texto, estado: 'PENDIENTE', idAutorizadoPor: null, apodoAutorizadoPor: null, fechaRegistro: ahoraLocal() }).subscribe({
      next: (g) => {
        this.guardando.set(false);
        const que = this.etiqueta(t);
        this.nS.avisar(t.idUsuario, 'TURNO', `Se registró un cambio en tu turno de ${que} (${texto}). Si no estás de acuerdo, habla con la delegada.`, g.idExcepcion).subscribe();
        this.nS.avisar(this.idSustituta(), 'TURNO', `Te propusieron reemplazar a ${this.apodo(t.idUsuario)} en ${que}. Si no puedes, avísale a la delegada antes de que lo aprueben.`, g.idExcepcion).subscribe();
        this.ui.exito('Cambio registrado y avisado a las dos. Queda pendiente de aprobar.');
        this.idTurno.set(null); this.idSustituta.set(null); this.detalle = '';
        this.cargar();
      },
      error: (e) => { this.guardando.set(false); this.error.set(textoError(e, 'No se pudo registrar el cambio.')); },
    });
  }

  // Aprobar o rechazar (la delegada debe estar en su periodo; lo controla el backend)
  decidir(c: ExcepcionTurnoDTO, estado: 'APROBADA' | 'RECHAZADA'): void {
    const t = this.turnoDe(c);
    const detalle = estado === 'APROBADA'
      ? (c.idSustituta ? `${c.apodoSustituta} hará el turno de ${this.apodo(t?.idUsuario)}.` : `${this.apodo(t?.idUsuario)} tendrá más plazo para entregar.`)
      : 'El turno sigue como estaba.';
    this.ui.confirmar({ titulo: estado === 'APROBADA' ? '¿Aprobar el cambio?' : '¿Rechazar el cambio?', detalle, boton: estado === 'APROBADA' ? 'Sí, aprobar' : 'Sí, rechazar', peligro: estado === 'RECHAZADA' })
      .subscribe((si) => {
        if (!si) return;
        const yo = yoDe(this.usuarias())?.id ?? null;
        this.xS.update({ ...c, estado, idAutorizadoPor: yo }).pipe(
          switchMap((g) => (estado === 'APROBADA' && c.idSustituta && t && this.esAdmin
            ? pasarTurnoA(this.tS, t, c.idSustituta, c.motivo, this.apodo(t.idUsuario)).pipe(map(() => 'El turno ya es de ' + c.apodoSustituta + '.'), catchError((e) => of('Aprobado, pero el turno no pasó: ' + textoError(e, 'revisa su participación.'))))
            : of(estado === 'APROBADA' && c.idSustituta ? 'Aprobado. La administrativa pasará el turno a ' + c.apodoSustituta + '.' : estado === 'APROBADA' ? 'Cambio aprobado.' : 'Cambio rechazado.'))),
        ).subscribe({
          next: (msg) => {
            const que = this.etiqueta(t);
            const txt = estado === 'APROBADA'
              ? (c.idSustituta ? `Se aprobó el cambio: ${c.apodoSustituta} hará el turno de ${que} en lugar de ${this.apodo(t?.idUsuario)}.` : `Se aprobó tu cambio en ${que}: tienes más plazo para entregar.`)
              : `Se rechazó el cambio en ${que}: el turno sigue como estaba.`;
            this.nS.avisarVarias([t?.idUsuario, c.idSustituta], 'TURNO', txt, c.idExcepcion).subscribe();
            this.ui.exito(msg);
            this.cargar();
          },
          error: (e) => this.ui.error(textoError(e, 'No se pudo guardar la decisión.')),
        });
      });
  }

  // Aprobado por la delegada con reemplazo: la administrativa pasa el turno
  porAplicar(c: ExcepcionTurnoDTO): boolean {
    const t = this.turnoDe(c);
    return this.esAdmin && c.estado === 'APROBADA' && !!c.idSustituta && !!t && t.idUsuario !== c.idSustituta && t.fechaProgramada >= hoyISO();
  }

  aplicar(c: ExcepcionTurnoDTO): void {
    const t = this.turnoDe(c)!;
    pasarTurnoA(this.tS, t, c.idSustituta!, c.motivo, this.apodo(t.idUsuario)).subscribe({
      next: () => {
        this.nS.avisarVarias([t.idUsuario, c.idSustituta], 'TURNO', `El turno de ${this.etiqueta(t)} ahora es de ${c.apodoSustituta}.`, c.idExcepcion).subscribe();
        this.ui.exito(`El turno ya es de ${c.apodoSustituta}.`);
        this.cargar();
      },
      error: (e) => this.ui.error(textoError(e, 'No se pudo pasar el turno.')),
    });
  }
}
