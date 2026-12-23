import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { NotificacionListDTO } from '../../../models/NotificacionListDTO';
import { ExcepcionTurnoDTO } from '../../../models/ExcepcionTurnoDTO';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Avisolecturaservice } from '../../../services/avisolecturaservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Excepcionservice } from '../../../services/excepcionservice';
import { Roleservice } from '../../../services/roleservice';
import { Usersservice } from '../../../services/usersservice';
import { Ui } from '../../../services/uiservice';
import { TIPO_PEDIDO, TIPO_RESPUESTA, idsConRol, leerPedido } from '../../ayudacomponent/pedidos-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Avisos y turnos (delegada): pedidos de las chicas, sus avisos y los cambios de turno
@Component({
  selector: 'app-avisolistcomponent',
  imports: [Mascotacomponent, DatePipe, FormsModule, RouterLink, MatIconModule],
  templateUrl: './avisolistcomponent.html',
  styleUrl: './avisolistcomponent.css',
})
export class Avisolistcomponent implements OnInit {
  pedidos: NotificacionListDTO[] = [];
  misAvisos: AvisoListDTO[] = [];
  lecturas = new Map<number, number>();
  cambios: ExcepcionTurnoDTO[] = [];
  apodos = new Map<number, string>();
  roles: RoleListDTO[] = [];
  respondiendo: number | null = null;
  respuesta: string = '';
  miId: number = 0;
  cargando: boolean = true;

  constructor(
    private aS: Avisoservice,
    private alS: Avisolecturaservice,
    private nS: Notificacionesservice,
    private eS: Excepcionservice,
    private rS: Roleservice,
    private uS: Usersservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: (yo) => { this.miId = yo.id ?? 0; this.listar(); } });
  }

  listar(): void {
    forkJoin({
      noLeidas: this.nS.listarNoLeidas(this.miId),
      avisos: this.aS.listarRecientes(),
      cambios: this.eS.list(),
      usuarias: this.uS.list(),
      roles: this.rS.list(),
    }).subscribe({
      next: ({ noLeidas, avisos, cambios, usuarias, roles }) => {
        this.apodos = new Map(usuarias.map((u) => [u.id, u.apodo || u.username]));
        this.roles = roles;
        this.pedidos = noLeidas.filter((n) => n.tipo === TIPO_PEDIDO).sort((a, b) => a.fecha.localeCompare(b.fecha));
        this.misAvisos = avisos.filter((a) => a.idUsuario === this.miId);
        this.cambios = [...cambios].sort((a, b) => String(b.fechaRegistro ?? '').localeCompare(String(a.fechaRegistro ?? ''))).slice(0, 3);
        this.misAvisos.forEach((a) => this.alS.contarLecturas(a.idAviso).subscribe({ next: (n) => { this.lecturas.set(a.idAviso, n); this.cdr.detectChanges(); } }));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  pedido(n: NotificacionListDTO) {
    return leerPedido(n.mensaje);
  }

  quien(n: NotificacionListDTO): string {
    return this.apodos.get(n.idEvento ?? 0) ?? 'Una chica';
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  hace(fecha: string): string {
    const min = Math.max(0, Math.round((Date.now() - new Date(fecha).getTime()) / 60000));
    if (min < 60) return `hace ${min || 1} min`;
    if (min < 1440) return `hace ${Math.round(min / 60)} h`;
    return min < 2880 ? 'ayer' : `hace ${Math.round(min / 1440)} días`;
  }

  abrirRespuesta(n: NotificacionListDTO): void {
    this.respondiendo = this.respondiendo === n.idNotificacion ? null : n.idNotificacion;
    this.respuesta = '';
  }

  // Responder: le llega a la chica y el pedido queda atendido
  responder(n: NotificacionListDTO): void {
    const texto = this.respuesta.trim();
    if (!texto) return;
    forkJoin([this.nS.avisar(n.idEvento, TIPO_RESPUESTA, texto), this.nS.marcarLeida(n.idNotificacion)]).subscribe({
      next: () => { this.ui.exito('Respuesta enviada'); this.respondiendo = null; this.listar(); },
      error: () => this.ui.error('No se pudo enviar la respuesta'),
    });
  }

  // Pasar a la administración
  pasar(n: NotificacionListDTO): void {
    const admins = idsConRol(this.roles, 'ADMIN');
    if (!admins.length) { this.ui.error('No hay administración registrada'); return; }
    forkJoin([this.nS.avisarVarias(admins, TIPO_PEDIDO, n.mensaje, n.idEvento), this.nS.marcarLeida(n.idNotificacion)]).subscribe({
      next: () => {
        this.nS.avisar(n.idEvento, TIPO_RESPUESTA, 'Tu pedido pasó a la administración. Ellas te responderán.').subscribe();
        this.ui.exito('Lo pasaste a la administración');
        this.listar();
      },
      error: () => this.ui.error('No se pudo pasar'),
    });
  }

  // Retirar: el aviso deja de verse, pero queda guardado
  retirar(a: AvisoListDTO): void {
    this.ui.confirmar({ titulo: '¿Retirar este aviso?', detalle: `«${a.titulo}» dejará de verse. Queda guardado en el historial.`, boton: 'Retirar', peligro: true }).subscribe((si) => {
      if (!si) return;
      // DELETE en el backend es un retiro controlado: lo desactiva y guarda «RETIRO» en el historial
      this.aS.delete(a.idAviso).subscribe({
        next: () => { this.ui.exito('Aviso retirado'); this.listar(); },
        error: () => this.ui.error('No se pudo retirar'),
      });
    });
  }

  nombreTipo(tipo: string): string {
    return { URGENTE: 'Urgente', REUNION: 'Reunión', LIMPIEZA: 'Limpieza', INFORMATIVO: 'Informativo' }[tipo] ?? tipo;
  }

  color(tipo: string): string {
    return { URGENTE: 'naranja', REUNION: 'morado', LIMPIEZA: 'verde' }[tipo] ?? '';
  }
}
