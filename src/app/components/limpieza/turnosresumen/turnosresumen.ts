import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Turnosservice } from '../../../services/turnosservice';
import { Grupolimpiezaservice } from '../../../services/grupolimpiezaservice';
import { Grupozonaservice } from '../../../services/grupozonaservice';
import { Zonasservice } from '../../../services/zonasservice';
import { Entregasservice } from '../../../services/entregasservice';
import { Excepcionservice } from '../../../services/excepcionservice';
import { Usersservice } from '../../../services/usersservice';
import { Automatizacionservice } from '../../../services/automatizacionservice';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { GrupoLimpiezaDTO } from '../../../models/GrupoLimpiezaDTO';
import { GrupoZonaDTO } from '../../../models/GrupoZonaDTO';
import { ZonaDTO } from '../../../models/ZonaDTO';
import { EntregaDTO } from '../../../models/EntregaDTO';
import { ExcepcionTurnoDTO } from '../../../models/ExcepcionTurnoDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { apodoDe, hoyISO, textoError } from '../../usuarioscomponent/usuarias-util';
import { porcentajeAlDia } from '../limpieza-util';
import { aISO, chipEntrega, deISO, fechaHora, finDeMes, iconoZona, mesISO, nombreMes, sumarMes, textoEntrega } from '../limpieza-util';
import { Ui } from '../../../services/uiservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { NotificacionListDTO } from '../../../models/NotificacionListDTO';
import { desacuerdosPorDecidir } from '../desacuerdo-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

const COLORES = ['durazno', 'lavanda', 'celeste', 'menta', 'oro', 'lila'];

// Mockup 04_admin_03: Turnos y zonas (rotación de limpieza del mes y tareas automáticas)
@Component({
  selector: 'app-turnosresumen',
  imports: [Mascotacomponent, RouterLink, MatIconModule],
  templateUrl: './turnosresumen.html',
  styleUrl: './turnosresumen.css',
})
export class Turnosresumencomponent implements OnInit {
  private readonly tS = inject(Turnosservice);
  private readonly gS = inject(Grupolimpiezaservice);
  private readonly gzS = inject(Grupozonaservice);
  private readonly zS = inject(Zonasservice);
  private readonly eS = inject(Entregasservice);
  private readonly xS = inject(Excepcionservice);
  private readonly uS = inject(Usersservice);
  private readonly aS = inject(Automatizacionservice);
  private readonly ui = inject(Ui);
  private readonly nS = inject(Notificacionesservice);
  readonly nombreMes = nombreMes;
  readonly icono = iconoZona;
  readonly chipEntrega = chipEntrega;
  readonly textoEntrega = textoEntrega;
  readonly fechaHora = fechaHora;

  mes = signal(mesISO());
  cargando = signal(true);
  turnos = signal<TurnoDTO[]>([]);
  grupos = signal<GrupoLimpiezaDTO[]>([]);
  gz = signal<GrupoZonaDTO[]>([]);
  zonas = signal<ZonaDTO[]>([]);
  entregas = signal<EntregaDTO[]>([]);
  cambios = signal<ExcepcionTurnoDTO[]>([]);
  notis = signal<NotificacionListDTO[]>([]);
  private todos = signal<TurnoDTO[]>([]);
  usuarias = signal<UsersListDTO[]>([]);
  ejecutando = signal<string | null>(null);
  resultado = signal<string[]>([]);

  readonly proximoMes = computed(() => sumarMes(mesISO(), 1));

  // Una tarjeta por grupo (o zona suelta) con quién la tiene este mes
  readonly tarjetas = computed(() => {
    const limpieza = this.turnos().filter((t) => t.tipoActividad === 'LIMPIEZA' && t.fechaProgramada.startsWith(this.mes()));
    const mapa = new Map<string, { titulo: string; zonas: string[]; turnos: TurnoDTO[] }>();
    for (const t of limpieza) {
      const g = this.grupos().find((x) => x.idGrupo === t.idGrupoLimpieza);
      const clave = g ? `g${g.idGrupo}` : `z${t.idZona}`;
      if (!mapa.has(clave)) {
        const zonas = g ? this.gz().filter((x) => x.idGrupo === g.idGrupo).map((x) => this.nombreZona(x.idZona)) : [this.nombreZona(t.idZona)];
        mapa.set(clave, { titulo: zonas.join(' y ') || g?.nombre || 'Sin zona', zonas, turnos: [] });
      }
      mapa.get(clave)!.turnos.push(t);
    }
    return [...mapa.values()].map((v, i) => ({ ...v, color: COLORES[i % COLORES.length], grupo: v.turnos[0].idGrupoLimpieza ? this.grupos().find((g) => g.idGrupo === v.turnos[0].idGrupoLimpieza)?.nombre : null }));
  });

  readonly porResolver = computed(() => this.entregas().filter((e) => ['PENDIENTE', 'EN_REVISION', 'OBSERVADA'].includes(e.estadoRevision) && !this.desacuerdos().includes(e))
    .sort((a, b) => (a.fechaLimiteRevision ?? '').localeCompare(b.fechaLimiteRevision ?? '')));
  // La usuaria y la revisora no se ponen de acuerdo y la administración todavía no decide
  readonly desacuerdos = computed(() => desacuerdosPorDecidir(this.entregas(), this.todos(), this.notis()));
  readonly porRevisar = computed(() => this.entregas().filter((e) => ['PENDIENTE', 'EN_REVISION'].includes(e.estadoRevision)).length);
  readonly alDia = computed(() => {
    const t = this.turnos().filter((x) => x.tipoActividad === 'LIMPIEZA' && x.fechaProgramada.startsWith(this.mes()));
    return porcentajeAlDia(t, (id) => this.estado({ idTurno: id } as TurnoDTO), hoyISO());
  });
  readonly cambiosPendientes = computed(() => this.cambios().filter((c) => c.estado === 'PENDIENTE').length);
  readonly generadaEl = computed(() => {
    const t = this.turnos().find((x) => x.tipoActividad === 'LIMPIEZA' && x.fechaProgramada.startsWith(this.mes()) && x.fechaGeneracion);
    return t?.fechaGeneracion ? deISO(t.fechaGeneracion).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : null;
  });

  ngOnInit(): void {
    forkJoin({ g: this.gS.list(), gz: this.gzS.list(), z: this.zS.list(), u: this.uS.list(), t: this.tS.list().pipe(catchError(() => of([]))),
      e: this.eS.list().pipe(catchError(() => of([]))), x: this.xS.list().pipe(catchError(() => of([]))), n: this.nS.list().pipe(catchError(() => of([] as NotificacionListDTO[]))) }).subscribe({
      next: (r) => {
        this.grupos.set(r.g); this.gz.set(r.gz); this.zonas.set(r.z); this.usuarias.set(r.u); this.entregas.set(r.e); this.cambios.set(r.x);
        this.turnosTodos = r.t; this.todos.set(r.t); this.notis.set(r.n);
        this.cargarMes();
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar.')); },
    });
  }

  cargarMes(): void {
    this.cargando.set(true);
    this.tS.listarPorFechas(`${this.mes()}-01`, finDeMes(this.mes())).subscribe({
      next: (t) => { this.turnos.set(t); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los turnos.')); },
    });
  }

  moverMes(n: number): void {
    this.mes.set(sumarMes(this.mes(), n));
    this.cargarMes();
  }

  nombreZona(id: number | null): string {
    return this.zonas().find((z) => z.idZona === id)?.nombre ?? '';
  }

  apodo(id: number | null): string {
    return apodoDe(this.usuarias(), id);
  }

  // Estado de la última entrega de ese turno
  estado(t: TurnoDTO): string | null {
    const l = this.entregas().filter((e) => e.idTurno === t.idTurno).sort((a, b) => (b.fechaEntrega ?? '').localeCompare(a.fechaEntrega ?? ''));
    return l[0]?.estadoRevision ?? null;
  }

  duenaDe(e: EntregaDTO): string {
    return this.apodo(this.turnosTodos.find((t) => t.idTurno === e.idTurno)?.idUsuario ?? null);
  }
  private turnosTodos: TurnoDTO[] = [];

  generarRotacion(): void {
    const mes = this.proximoMes();
    this.ui.confirmar({ titulo: `¿Generar la rotación de ${nombreMes(mes)}?`, detalle: 'Cada usuaria pasa al grupo siguiente. Si ya existe, no se duplica.', boton: 'Sí, generar' })
      .subscribe((si) => si && this.correr('rotacion', this.aS.rotacionLimpieza(mes), () => { this.mes.set(mes); this.cargarMes(); }));
  }

  generarSemana(tipo: 'BASURA' | 'COMPRAS'): void {
    const lunes = new Date(); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
    this.correr(tipo, this.aS.rotacionSemanal(tipo, aISO(lunes)), () => this.cargarMes());
  }

  private correr(clave: string, pet: ReturnType<Automatizacionservice['diarias']>, despues: () => void): void {
    this.ejecutando.set(clave);
    pet.subscribe({
      next: (r) => {
        this.ejecutando.set(null);
        this.resultado.set(r.length ? r : ['No había nada nuevo que generar.']);
        // El backend responde 200 aunque no genere nada: se avisa según su mensaje
        if (r.some((x) => x.startsWith('No se generó'))) this.ui.error('No se generó: mira el motivo debajo de los botones.');
        else this.ui.exito(r.some((x) => x.includes('ya existe')) ? 'Ya estaba generada: no se duplicó nada.' : 'Rotación generada.');
        despues();
      },
      error: (e) => { this.ejecutando.set(null); this.ui.error(textoError(e, 'No se pudo ejecutar.')); },
    });
  }
}
