import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Pestanascomponent, PESTANAS_GRUPOS } from '../../../shared/pestanas/pestanas';
import { Grupolimpiezaservice } from '../../../services/grupolimpiezaservice';
import { Grupozonaservice } from '../../../services/grupozonaservice';
import { Zonasservice } from '../../../services/zonasservice';
import { Turnosservice } from '../../../services/turnosservice';
import { Participacionservice } from '../../../services/participacionservice';
import { Usersservice } from '../../../services/usersservice';
import { Roleservice } from '../../../services/roleservice';
import { GrupoLimpiezaDTO } from '../../../models/GrupoLimpiezaDTO';
import { GrupoZonaDTO } from '../../../models/GrupoZonaDTO';
import { ZonaDTO } from '../../../models/ZonaDTO';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { ParticipacionActividadDTO } from '../../../models/ParticipacionActividadDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { ACTIVIDADES, NOMBRE_ACTIVIDAD, hoyISO, iniciales, textoError } from '../../../shared/usuarias-util';
import { aISO, deISO, finDeMes, mesISO } from '../../../shared/limpieza-util';
import { Ui } from '../../../shared/ui';

const COLORES = ['celeste', 'lavanda', 'durazno', 'oro', 'menta'];

// Mockup 04_admin_10: Grupos y actividades
@Component({
  selector: 'app-gruposresumen',
  imports: [RouterLink, MatIconModule, Pestanascomponent],
  templateUrl: './gruposresumen.html',
  styleUrls: ['../../../shared/modulo.css', './gruposresumen.css'],
})
export class Gruposresumencomponent implements OnInit {
  private readonly gS = inject(Grupolimpiezaservice);
  private readonly gzS = inject(Grupozonaservice);
  private readonly zS = inject(Zonasservice);
  private readonly tS = inject(Turnosservice);
  private readonly pS = inject(Participacionservice);
  private readonly uS = inject(Usersservice);
  private readonly rS = inject(Roleservice);
  private readonly ui = inject(Ui);
  readonly pestanas = PESTANAS_GRUPOS;
  readonly actividades = ACTIVIDADES;
  readonly nombreAct = NOMBRE_ACTIVIDAD;
  readonly iniciales = iniciales;

  cargando = signal(true);
  grupos = signal<GrupoLimpiezaDTO[]>([]);
  gz = signal<GrupoZonaDTO[]>([]);
  zonas = signal<ZonaDTO[]>([]);
  turnos = signal<TurnoDTO[]>([]);
  part = signal<ParticipacionActividadDTO[]>([]);
  usuarias = signal<UsersListDTO[]>([]);
  admins = signal<Set<number>>(new Set());
  guardando = signal<string | null>(null);

  readonly hoy = hoyISO();
  readonly mes = mesISO();

  readonly tarjetas = computed(() => this.grupos()
    .filter((g) => !g.fechaFin || g.fechaFin >= this.hoy)
    .map((g, i) => {
      const zonas = this.gz().filter((x) => x.idGrupo === g.idGrupo).map((x) => this.zonas().find((z) => z.idZona === x.idZona)).filter((z): z is ZonaDTO => !!z);
      const miembros = this.turnos().filter((t) => t.idGrupoLimpieza === g.idGrupo && t.tipoActividad === 'LIMPIEZA')
        .map((t) => this.usuarias().find((u) => u.id === t.idUsuario)).filter((u): u is UsersListDTO => !!u);
      const esfuerzo = g.esfuerzoTotal ?? zonas.reduce((s, z) => s + (z.esfuerzoEstimado ?? 0), 0);
      return { g, zonas, miembros: [...new Map(miembros.map((m) => [m.id, m])).values()], esfuerzo, color: COLORES[i % COLORES.length] };
    }));

  // Beneficiarias activas (la administrativa no entra en rotaciones)
  readonly filas = computed(() => this.usuarias().filter((u) => u.enabled && !this.admins().has(u.id)).sort((a, b) => a.apodo.localeCompare(b.apodo)));

  ngOnInit(): void {
    const ini = `${this.mes}-01`;
    forkJoin({
      g: this.gS.list(), gz: this.gzS.list(), z: this.zS.list(),
      t: this.tS.listarPorFechas(ini, finDeMes(this.mes)).pipe(catchError(() => of([]))),
      p: this.pS.list(), u: this.uS.list(), r: this.rS.list().pipe(catchError(() => of([]))),
    }).subscribe({
      next: (r) => {
        this.grupos.set(r.g); this.gz.set(r.gz); this.zonas.set(r.z); this.turnos.set(r.t);
        this.part.set(r.p); this.usuarias.set(r.u);
        this.admins.set(new Set(r.r.filter((x) => x.rol === 'ADMIN').map((x) => x.userId)));
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los grupos.')); },
    });
  }

  rango(g: GrupoLimpiezaDTO): string {
    const f = (v: string) => deISO(v).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: g.fechaFin ? undefined : 'numeric' });
    return g.fechaFin ? `${f(g.fechaInicio)} – ${deISO(g.fechaFin).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })}` : `desde ${f(g.fechaInicio)}`;
  }

  nombres(m: UsersListDTO[]): string {
    if (!m.length) return 'Sin turno este mes';
    return m.length === 1 ? m[0].apodo : m.slice(0, -1).map((x) => x.apodo).join(', ') + ' y ' + m[m.length - 1].apodo;
  }

  participa(u: UsersListDTO, act: string): boolean {
    return !!this.part().find((p) => p.idUsuario === u.id && p.tipoActividad === act)?.activa;
  }

  // Prende o apaga la participación (PUT, o POST si no existía)
  alternar(u: UsersListDTO, act: string): void {
    const clave = `${u.id}-${act}`;
    if (this.guardando()) return;
    const p = this.part().find((x) => x.idUsuario === u.id && x.tipoActividad === act);
    const nuevo = !(p?.activa ?? false);
    this.guardando.set(clave);
    const pet = p ? this.pS.update({ ...p, activa: nuevo }) : this.pS.insert({ idParticipacion: null as any, tipoActividad: act, activa: true, idUsuario: u.id });
    pet.subscribe({
      next: (g) => {
        this.part.update((l) => (p ? l.map((x) => (x.idParticipacion === p.idParticipacion ? g : x)) : [...l, g]));
        this.guardando.set(null);
        this.ui.exito(`${u.apodo}: ${nuevo ? 'participa' : 'ya no participa'} en ${this.nombreAct[act].toLowerCase()}.`);
      },
      error: (e) => { this.guardando.set(null); this.ui.error(textoError(e, 'No se pudo guardar.')); },
    });
  }

  hoyTexto(): string {
    return aISO(new Date());
  }
}
