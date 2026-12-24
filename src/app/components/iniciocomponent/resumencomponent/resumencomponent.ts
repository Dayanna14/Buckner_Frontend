import { ChangeDetectorRef, Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { NotificacionListDTO } from '../../../models/NotificacionListDTO';
import { MenuSemanalDTO } from '../../../models/MenuSemanalDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Roleservice } from '../../../services/roleservice';
import { Gastoservice } from '../../../services/gastoservice';
import { Pendientesservice } from '../../../services/pendientesservice';
import { PendienteCasaDTO } from '../../../models/PendienteCasaDTO';
import { DatosLimpieza, Milimpiezadatos, zonasDeTurno } from '../../limpieza/mi-limpieza.datos';
import { iconoZona, porcentajeAlDia } from '../../limpieza/limpieza-util';
import { desacuerdosPorDecidir } from '../../limpieza/desacuerdo-util';
import { cuando, tipoDe } from '../../pendientescomponent/pendientes-util';
import { Cumpleanosproximoscomponent } from '../../cumpleanoscomponent/cumpleanosproximoscomponent/cumpleanosproximoscomponent';
import { Casahoycomponent } from '../casahoycomponent/casahoycomponent';
import { hoyISO } from '../../usuarioscomponent/usuarias-util';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Periodoservice } from '../../../services/periodoservice';
import { Ui } from '../../../services/uiservice';
import { TIPO_PEDIDO, TIPO_RESPUESTA, idsConRol, leerPedido } from '../../ayudacomponent/pedidos-util';
import { mesActual, nombreMes, rangoMes } from '../../gastocomponent/gasto-util';

interface Decision { icono: string; color: string; titulo: string; detalle: string; chip: string; chipColor: string; link: string; }
interface Limpieza { idTurno: number | null; quien: string; zona: string; icono: string; texto: string; color: string; orden: number; }
interface Hecho { titulo: string; detalle: string; }

// Panel de la administración (mockup «Admin · Panel»): solo lo que necesita de ella
@Component({
  selector: 'app-resumencomponent',
  imports: [Casahoycomponent, Cumpleanosproximoscomponent, CurrencyPipe, FormsModule, RouterLink, MatIconModule],
  templateUrl: './resumencomponent.html',
  styleUrl: './resumencomponent.css',
})
export class Resumencomponent implements OnInit {
  // Signal: el nombre llega del backend después de pintar el saludo
  nombre = signal('');
  miId: number = 0;
  chicas: number = 0;
  alDia: number = 0;
  gastado: number = 0;
  mes: string = mesActual();
  pedidos: NotificacionListDTO[] = [];
  pedidosDelegada: number = 0;
  decisiones: Decision[] = [];
  hechos: Hecho[] = [];
  limpiezas: Limpieza[] = [];
  abiertos: PendienteCasaDTO[] = [];
  readonly tipoDe = tipoDe;
  readonly cuando = cuando;
  apodos = new Map<number, string>();
  casos = new Map<number, number>(); // usuaria → entrega en desacuerdo
  respondiendo: number | null = null;
  respuesta: string = '';
  cargando: boolean = true;

  constructor(
    private uS: Usersservice,
    private nS: Notificacionesservice,
    private rS: Roleservice,
    private gS: Gastoservice,
    private dS: Milimpiezadatos,
    private peS: Pendientesservice,
    private mS: Menussemanalesservice,
    private pS: Periodoservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: (yo) => { this.miId = yo.id; this.nombre.set((yo.apodo || yo.username).split(' ')[0]); this.listar(); } });
  }

  // Si una parte falla, el panel muestra lo demás
  private seguro<T>(o: import('rxjs').Observable<T>, vacio: T) {
    return o.pipe(catchError(() => of(vacio)));
  }

  listar(): void {
    const r = rangoMes(this.mes);
    forkJoin({
      usuarias: this.seguro(this.uS.list(), [] as UsersListDTO[]),
      roles: this.seguro(this.rS.list(), [] as RoleListDTO[]),
      notis: this.seguro(this.nS.list(), [] as NotificacionListDTO[]),
      gastos: this.seguro(this.gS.listarPorRango(r.inicio, r.fin), []),
      limpieza: this.seguro(this.dS.cargar(), null as DatosLimpieza | null),
      abiertos: this.seguro(this.peS.listarAbiertos(), [] as PendienteCasaDTO[]),
      menus: this.seguro(this.mS.list(), [] as MenuSemanalDTO[]),
      periodos: this.seguro(this.pS.list(), []),
    }).subscribe(({ usuarias, roles, notis, gastos, limpieza, abiertos, menus, periodos }) => {
      const entregas = limpieza?.entregas ?? [];
      const turnos = limpieza?.turnos ?? [];
      this.abiertos = abiertos;
      const enDesacuerdo = desacuerdosPorDecidir(entregas, turnos, notis);
      this.casos = new Map(enDesacuerdo.map((e) => [turnos.find((t) => t.idTurno === e.idTurno)?.idUsuario ?? 0, e.idEntrega!] as [number, number]));
      const admins = idsConRol(roles, 'ADMIN');
      const delegadas = idsConRol(roles, 'DELEGADA');
      const activas = usuarias.filter((u) => u.enabled && !admins.includes(u.id));
      this.apodos = new Map(usuarias.map((u) => [u.id, u.apodo || u.username]));
      this.chicas = activas.length;
      // Los gastos anulados no cuentan (igual que el total del reporte del mes)
      this.gastado = gastos.filter((g) => g.estado !== 'ANULADO').reduce((s, g) => s + Number(g.monto), 0);

      // Limpiezas al día: misma regla que la pantalla Limpieza (aceptada, o en plazo y sin rechazo)
      const ultima = new Map<number, string>();
      [...entregas].sort((a, b) => (a.fechaEntrega ?? '').localeCompare(b.fechaEntrega ?? '')).forEach((e) => { if (e.idTurno) ultima.set(e.idTurno, e.estadoRevision); });
      const delMes = turnos.filter((t) => t.tipoActividad === 'LIMPIEZA' && t.estado !== 'CANCELADO' && t.fechaProgramada.startsWith(this.mes));
      this.alDia = porcentajeAlDia(delMes, (id) => (id == null ? null : ultima.get(id) ?? null), hoyISO());
      // Cómo va cada chica: primero lo que necesita atención
      this.limpiezas = !limpieza ? [] : delMes.map((x) => {
        const zonas = zonasDeTurno(x, limpieza);
        return { idTurno: x.idTurno, quien: this.apodos.get(x.idUsuario ?? 0) ?? 'Sin asignar', zona: zonas.map((z) => z.nombre).join(' y ') || 'Sin zona',
          icono: iconoZona(zonas[0]?.nombre ?? ''), ...this.estadoLimpieza(ultima.get(x.idTurno ?? 0), x.fechaProgramada) };
      }).sort((a, b) => a.orden - b.orden || a.quien.localeCompare(b.quien));

      // Pedidos de ayuda: los míos y los que atiende la delegada
      this.pedidos = notis.filter((n) => n.tipo === TIPO_PEDIDO && !n.leida && n.idUsuario === this.miId).sort((a, b) => a.fecha.localeCompare(b.fecha));
      this.pedidosDelegada = notis.filter((n) => n.tipo === TIPO_PEDIDO && !n.leida && delegadas.includes(n.idUsuario) && !admins.includes(n.idUsuario)).length;

      // Por decidir
      const d: Decision[] = [];
      menus.filter((m) => m.estado === 'PROPUESTO').forEach((m) => d.push({ icono: 'restaurant', color: 'naranja', titulo: `Menú del ${this.dia(m.fechaInicio)} al ${this.dia(m.fechaFin)}`, detalle: `${m.apodoGeneradoPor ?? 'La delegada'} lo envió para aprobar`, chip: 'Aprobar', chipColor: 'amarillo', link: '/cocina/aprobar' }));
      const en30 = this.enDias(30);
      activas.filter((u) => u.fechaEgreso && u.fechaEgreso >= this.enDias(0) && u.fechaEgreso <= en30).forEach((u) => d.push({ icono: 'person', color: '', titulo: `${u.apodo} egresa en ${this.diasHasta(u.fechaEgreso!)} días`, detalle: 'Revisa su ficha y prepara su salida', chip: 'Egreso', chipColor: 'morado', link: `/chicas/ficha/${u.id}` }));
      const activa = periodos.find((p) => p.estado === 'ACTIVA');
      const siguiente = periodos.some((p) => p.estado === 'PROGRAMADA' || p.estado === 'PROPUESTA');
      if (activa && !siguiente && activa.fechaFin <= en30) {
        d.push({ icono: 'groups', color: 'verde', titulo: nombreMes(activa.fechaFin.slice(0, 7)) === nombreMes(this.mes) ? 'Delegada del próximo mes' : `Delegada de ${nombreMes(activa.fechaFin.slice(0, 7))}`, detalle: `Termina el periodo de ${this.apodos.get(activa.idUsuario ?? 0) ?? 'la delegada'} · haz el sorteo`, chip: 'Sorteo', chipColor: 'verde', link: '/delegadas/sorteo' });
      }
      this.decisiones = d;

      // Lo que hizo la app sola
      const h: Hecho[] = [];
      menus.filter((m) => m.publicadoAutomatico && m.fechaPublicacion).sort((a, b) => b.fechaPublicacion!.localeCompare(a.fechaPublicacion!)).slice(0, 1)
        .forEach((m) => h.push({ titulo: `Publicó el menú del ${this.dia(m.fechaInicio)}`, detalle: 'Nadie lo aprobó a tiempo' }));
      const auto = entregas.filter((e) => e.estadoRevision === 'ACEPTADA_AUTOMATICA' && (e.fechaEntrega ?? '').startsWith(this.mes)).length;
      if (auto) h.push({ titulo: `Aceptó ${auto} ${auto === 1 ? 'limpieza' : 'limpiezas'} que nadie revisó`, detalle: nombreMes(this.mes) });
      const escalados = notis.filter((n) => n.idUsuario === this.miId && n.mensaje.includes('pasó solo')).length;
      if (escalados) h.push({ titulo: `Te pasó ${escalados} ${escalados === 1 ? 'pedido' : 'pedidos'} sin respuesta`, detalle: 'La delegada no respondió en 2 días' });
      const hoy = new Date();
      const dias = 25 - hoy.getDate();
      h.push({ titulo: `La rotación de ${nombreMes(this.mesSiguiente())} sale el día 25`, detalle: dias > 0 ? (dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`) : 'Ya salió este mes' });
      this.hechos = h;

      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  private estadoLimpieza(e: string | undefined, vence: string): { texto: string; color: string; orden: number } {
    if (e?.startsWith('ACEPTADA')) return { texto: 'Aceptada', color: 'verde', orden: 4 };
    if (e === 'RECHAZADA') return { texto: 'Rechazada', color: 'rojo', orden: 0 };
    if (e === 'OBSERVADA') return { texto: 'Por corregir', color: 'naranja', orden: 1 };
    if (e) return { texto: 'En revisión', color: 'morado', orden: 2 };
    return vence.slice(0, 10) < hoyISO() ? { texto: 'Atrasada', color: 'rojo', orden: 0 } : { texto: 'Por entregar', color: 'amarillo', orden: 3 };
  }

  get saludo(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  get nombreDelMes(): string {
    return nombreMes(this.mes);
  }

  pedido(n: NotificacionListDTO) {
    return leerPedido(n.mensaje);
  }

  quien(n: NotificacionListDTO): string {
    return this.apodos.get(n.idEvento ?? 0) ?? 'Una chica';
  }

  // «Revisar el caso» abre directo la entrega en desacuerdo
  rutaCaso(n: NotificacionListDTO): unknown[] {
    const id = this.casos.get(n.idEvento ?? 0);
    return id ? ['/turnos/caso', id] : ['/turnos'];
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  abrirRespuesta(n: NotificacionListDTO): void {
    this.respondiendo = this.respondiendo === n.idNotificacion ? null : n.idNotificacion;
    this.respuesta = '';
  }

  responder(n: NotificacionListDTO): void {
    const texto = this.respuesta.trim();
    if (!texto) return;
    forkJoin([this.nS.avisar(n.idEvento, TIPO_RESPUESTA, texto), this.nS.marcarLeida(n.idNotificacion)]).subscribe({
      next: () => { this.ui.exito('Respuesta enviada'); this.respondiendo = null; this.listar(); },
      error: () => this.ui.error('No se pudo enviar'),
    });
  }

  resuelto(n: NotificacionListDTO): void {
    forkJoin([this.nS.avisar(n.idEvento, TIPO_RESPUESTA, 'La administración ya resolvió tu pedido.'), this.nS.marcarLeida(n.idNotificacion)]).subscribe({
      next: () => { this.ui.exito('Marcado como resuelto'); this.listar(); },
      error: () => this.ui.error('No se pudo marcar'),
    });
  }

  private dia(f: string): string {
    const d = new Date(f + 'T00:00:00');
    return `${d.getDate()} ${nombreMes(f.slice(0, 7)).slice(0, 3)}`;
  }

  private enDias(n: number): string {
    const d = new Date(Date.now() + n * 864e5);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private diasHasta(f: string): number {
    return Math.max(0, Math.round((new Date(f + 'T00:00:00').getTime() - Date.now()) / 864e5));
  }

  private mesSiguiente(): string {
    const d = new Date(); d.setMonth(d.getMonth() + 1, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
}
