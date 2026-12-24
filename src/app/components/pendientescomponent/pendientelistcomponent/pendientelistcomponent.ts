import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { EstadoPushDTO } from '../../../models/EstadoPushDTO';
import { PendienteCasaDTO } from '../../../models/PendienteCasaDTO';
import { RespuestaPendienteDTO } from '../../../models/RespuestaPendienteDTO';
import { Loginservice } from '../../../services/loginservice';
import { Pendientesservice } from '../../../services/pendientesservice';
import { Pushservice } from '../../../services/pushservice';
import { Ui } from '../../../services/uiservice';
import { Usersservice } from '../../../services/usersservice';
import { textoError } from '../../usuarioscomponent/usuarias-util';
import { cuando, soloInforma, tipoDe } from '../pendientes-util';

// Pendientes de la casa: lo abierto, lo resuelto y (para quien reportó, la delegada y la administración) quién lo vio
@Component({
  selector: 'app-pendientelistcomponent',
  imports: [RouterLink, MatIconModule],
  templateUrl: './pendientelistcomponent.html',
  styleUrl: './pendientelistcomponent.css',
})
export class Pendientelistcomponent implements OnInit {
  private readonly pS = inject(Pendientesservice);
  private readonly pushS = inject(Pushservice);
  private readonly uS = inject(Usersservice);
  private readonly ui = inject(Ui);
  readonly cuida = inject(Loginservice).hasAnyRole(['ADMIN', 'DELEGADA']);
  readonly tipoDe = tipoDe;
  readonly soloInforma = soloInforma;
  readonly cuando = cuando;

  todos = signal<PendienteCasaDTO[]>([]);
  miId = signal(0);
  filtro = signal<'ABIERTO' | 'RESUELTO'>('ABIERTO');
  cargando = signal(true);
  error = signal('');
  abierto = signal<number | null>(null);
  respuestas = signal<RespuestaPendienteDTO[]>([]);
  equipos = signal<EstadoPushDTO[]>([]);
  readonly visibles = computed(() => this.todos().filter((p) => p.estado === this.filtro()));
  readonly sinAvisos = computed(() => this.equipos().filter((e) => !e.equipos));

  ngOnInit(): void {
    this.listar();
    if (this.cuida) this.pushS.listarEstado().pipe(catchError(() => of([] as EstadoPushDTO[]))).subscribe((l) => this.equipos.set(l));
  }

  @HostListener('window:rb-contar')
  listar(): void {
    forkJoin({ yo: this.uS.yo(), l: this.pS.list() }).subscribe({
      next: ({ yo, l }) => { this.miId.set(yo.id ?? 0); this.todos.set(l); this.cargando.set(false); this.error.set(''); },
      error: (e) => { this.cargando.set(false); this.error.set(textoError(e, 'No se pudieron cargar los pendientes.')); },
    });
  }

  puedeCerrar(p: PendienteCasaDTO): boolean {
    return p.estado === 'ABIERTO' && (this.puedeVer(p) || p.idResponsable === this.miId());
  }

  puedeVer(p: PendienteCasaDTO): boolean {
    return this.cuida || p.idReportadoPor === this.miId();
  }

  resolver(p: PendienteCasaDTO): void {
    this.pS.resolver(p.idPendiente!).subscribe({
      next: () => { this.ui.exito('¡Listo! Quedó resuelto.'); this.listar(); },
      error: (e) => this.ui.error(textoError(e, 'No se pudo cerrar.')),
    });
  }

  verRespuestas(p: PendienteCasaDTO): void {
    if (this.abierto() === p.idPendiente) { this.abierto.set(null); return; }
    this.pS.listarRespuestas(p.idPendiente!).subscribe({
      next: (l) => { this.respuestas.set(l); this.abierto.set(p.idPendiente); },
      error: (e) => this.ui.error(textoError(e, 'No se pudo cargar.')),
    });
  }

  // Cuando una ya dijo «es mío» (o se resolvió), a las demás no se les pide más
  debe(p: PendienteCasaDTO, r: RespuestaPendienteDTO): boolean {
    return !r.respuesta && p.estado === 'ABIERTO' && (!p.idResponsable || p.idResponsable === r.idUsuario);
  }

  textoRespuesta(p: PendienteCasaDTO, r: RespuestaPendienteDTO): string {
    if (r.respuesta) return { ES_MIO: 'Es suyo', NO_ES_MIO: 'No es suyo', ENTERADA: 'Entendido' }[r.respuesta] + ' · ' + cuando(r.fechaRespuesta);
    if (!this.debe(p, r)) return r.fechaVisto ? 'Lo vio · ' + cuando(r.fechaVisto) : 'Ya no hacía falta';
    if (r.fechaVisto) return 'Lo vio y no respondió · ' + cuando(r.fechaVisto);
    return `No lo abrió · ${r.vecesAvisada} ${r.vecesAvisada === 1 ? 'recordatorio' : 'recordatorios'}`;
  }
}
