import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { EntregaDTO } from '../../../models/EntregaDTO';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { HistorialEntregaDTO } from '../../../models/HistorialEntregaDTO';
import { IntervencionEntregaDTO } from '../../../models/IntervencionEntregaDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Entregasservice } from '../../../services/entregasservice';
import { Turnosservice } from '../../../services/turnosservice';
import { Zonasservice } from '../../../services/zonasservice';
import { Usersservice } from '../../../services/usersservice';
import { Revisionesservice } from '../../../services/revisionesservice';
import { Itemsrevisionservice } from '../../../services/itemsrevisionservice';
import { Historialentregaservice } from '../../../services/historialentregaservice';
import { Ui } from '../../../services/uiservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { pedidosDeRevision } from '../desacuerdo-util';
import { fechaHora, textoEntrega } from '../limpieza-util';

interface Punto { texto: string; cumplido: boolean; observacion: string | null; }

// Revisar el caso (mockup «Admin · Revisar el caso»): la admin decide cuando la revisora rechazó una limpieza
@Component({
  selector: 'app-casoentrega',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './casoentrega.html',
  styleUrl: './casoentrega.css',
})
export class Casoentregacomponent implements OnInit {
  entrega: EntregaDTO | null = null;
  turno: TurnoDTO | null = null;
  zona: string = '';
  puntos: Punto[] = [];
  historial: HistorialEntregaDTO[] = [];
  usuarias: UsersListDTO[] = [];
  decision: 'ACEPTAR' | 'NUEVA_CORRECCION' | 'MANTENER_RECHAZO' = 'ACEPTAR';
  observacion: string = '';
  dias: number = 2;
  guardando: boolean = false;
  cargando: boolean = true;
  readonly fechaHora = fechaHora;
  readonly textoEntrega = textoEntrega;
  readonly opciones = [
    { clave: 'ACEPTAR' as const, icono: 'check_circle', titulo: 'Darla por buena', detalle: 'La limpieza queda aceptada' },
    { clave: 'NUEVA_CORRECCION' as const, icono: 'replay', titulo: 'Que la corrija', detalle: 'Le das unos días más' },
    { clave: 'MANTENER_RECHAZO' as const, icono: 'block', titulo: 'Mantener el rechazo', detalle: 'La revisora tenía razón' },
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eS: Entregasservice,
    private tS: Turnosservice,
    private zS: Zonasservice,
    private uS: Usersservice,
    private rS: Revisionesservice,
    private iS: Itemsrevisionservice,
    private hS: Historialentregaservice,
    private nS: Notificacionesservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.eS.listId(id).pipe(
      switchMap((e) => {
        this.entrega = e;
        return forkJoin({
          turno: this.tS.listId(e.idTurno!).pipe(catchError(() => of(null))),
          usuarias: this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))),
          revisiones: this.rS.listarPorEntrega(id).pipe(catchError(() => of([]))),
          historial: this.hS.listarPorEntrega(id).pipe(catchError(() => of([] as HistorialEntregaDTO[]))),
          zonas: this.zS.list().pipe(catchError(() => of([]))),
        });
      }),
      switchMap((r) => {
        this.turno = r.turno; this.usuarias = r.usuarias;
        this.historial = [...r.historial].sort((a, b) => (a.fecha ?? '').localeCompare(b.fecha ?? ''));
        this.zona = r.zonas.find((z) => z.idZona === r.turno?.idZona)?.nombre ?? 'Zona';
        const items = r.turno?.idZona ? this.iS.listarPorZona(r.turno.idZona).pipe(catchError(() => of([]))) : of([]);
        return items.pipe(switchMap((it) => of({ it, revisiones: r.revisiones })));
      }),
    ).subscribe({
      next: ({ it, revisiones }) => {
        this.puntos = revisiones.map((rv) => ({ texto: it.find((i) => i.idItem === rv.idItem)?.descripcion ?? 'Punto de revisión', cumplido: rv.cumplido, observacion: rv.observacion }));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.ui.error('No se encontró la entrega'); this.cdr.detectChanges(); },
    });
  }

  apodo(id: number | null | undefined): string {
    const u = this.usuarias.find((x) => x.id === id);
    return u ? u.apodo || u.username : '—';
  }

  get duena(): string {
    return this.apodo(this.turno?.idUsuario);
  }

  get revisora(): string {
    return this.apodo(this.entrega?.idRevisora);
  }

  get resuelta(): boolean {
    return !!this.entrega?.estadoRevision?.startsWith('ACEPTADA');
  }

  // Ya decidió antes: se le recuerda qué, pero puede cambiarlo
  get decidido(): string {
    const e = this.entrega;
    if (e?.decisionAdmin === 'NUEVA_CORRECCION') return `Ya decidiste que la corrija. Tiene plazo hasta el ${fechaHora(e.fechaLimiteCorreccion)}.`;
    return e?.decisionAdmin === 'MANTENER_RECHAZO' ? 'Ya decidiste mantener el rechazo.' : '';
  }

  get fallados(): number {
    return this.puntos.filter((p) => !p.cumplido).length;
  }

  decidir(): void {
    if (!this.entrega || !this.observacion.trim()) return;
    const obj = new IntervencionEntregaDTO();
    obj.idEntrega = this.entrega.idEntrega!;
    obj.decision = this.decision;
    obj.observacion = this.observacion.trim();
    obj.diasAdicionales = this.decision === 'NUEVA_CORRECCION' ? this.dias : null;
    this.guardando = true;
    this.eS.intervenir(obj).pipe(
      // Su pedido «No estoy de acuerdo» queda atendido
      switchMap(() => this.nS.list().pipe(
        switchMap((l) => { const p = pedidosDeRevision(l).filter((n) => n.idEvento === this.turno?.idUsuario); return p.length ? forkJoin(p.map((n) => this.nS.marcarLeida(n.idNotificacion).pipe(catchError(() => of(null))))) : of([]); }),
        catchError(() => of([])),
      )),
    ).subscribe({
      next: () => { this.ui.exito(this.entrega?.idRevisora ? `Listo: les avisamos a ${this.duena} y a ${this.revisora}` : `Listo: le avisamos a ${this.duena}`); this.router.navigate(['/turnos']); },
      error: (e) => { this.guardando = false; this.ui.error(e?.error?.message ?? 'No se pudo guardar la decisión'); this.cdr.detectChanges(); },
    });
  }
}
