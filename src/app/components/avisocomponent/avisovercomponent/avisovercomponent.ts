import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { AvisoLecturaInsertDTO } from '../../../models/AvisoLecturaInsertDTO';
import { NotificacionListDTO } from '../../../models/NotificacionListDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Avisolecturaservice } from '../../../services/avisolecturaservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Usersservice } from '../../../services/usersservice';

// Avisos: lo que publica la casa y lo que le llega a cada chica
@Component({
  selector: 'app-avisovercomponent',
  imports: [DatePipe, MatIconModule, MatSnackBarModule],
  templateUrl: './avisovercomponent.html',
  styleUrl: './avisovercomponent.css',
})
export class Avisovercomponent implements OnInit {
  avisos: AvisoListDTO[] = [];
  nuevos = new Set<number>();
  paraTi: NotificacionListDTO[] = [];
  filtro: string = 'TODOS';
  miId: number = 0;
  cargando: boolean = true;

  constructor(
    private aS: Avisoservice,
    private alS: Avisolecturaservice,
    private nS: Notificacionesservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({
      next: (yo) => {
        this.miId = yo.id ?? 0;
        forkJoin({ todos: this.aS.listarRecientes(), noLeidos: this.aS.noLeidos(this.miId), notis: this.nS.list() }).subscribe({
          next: ({ todos, noLeidos, notis }) => {
            this.avisos = todos;
            this.nuevos = new Set(noLeidos.map((a) => a.idAviso));
            // Para ti: lo que le llegó a ella (los pedidos de ayuda se ven en otra parte)
            this.paraTi = notis
              .filter((n) => n.idUsuario === this.miId && n.tipo !== 'PEDIDO')
              .sort((a, b) => b.fecha.localeCompare(a.fecha))
              .slice(0, 8);
            this.cargando = false;
            this.cdr.detectChanges();
          },
          error: () => { this.cargando = false; this.cdr.detectChanges(); },
        });
      },
    });
  }

  get filtrados(): AvisoListDTO[] {
    if (this.filtro === 'SIN_LEER') return this.avisos.filter((a) => this.nuevos.has(a.idAviso));
    if (this.filtro === 'TODOS') return this.avisos;
    return this.avisos.filter((a) => a.tipo === this.filtro);
  }

  // «Entendido»: queda como leído
  entendido(a: AvisoListDTO): void {
    const l: AvisoLecturaInsertDTO = { idLectura: null, idAviso: a.idAviso, idUsuario: this.miId, fechaLectura: this.ahora() };
    this.alS.insert(l).subscribe({
      next: () => { this.nuevos.delete(a.idAviso); this.cdr.detectChanges(); },
      error: () => this.snackBar.open('No se pudo marcar como leído', 'Cerrar', { duration: 3000, panelClass: ['noti-error'] }),
    });
  }

  // Al tocar algo de «Para ti» queda leído
  leer(n: NotificacionListDTO): void {
    if (n.leida) return;
    this.nS.marcarLeida(n.idNotificacion).subscribe({ next: () => { n.leida = true; this.cdr.detectChanges(); } });
  }

  color(tipo: string): string {
    return { URGENTE: 'naranja', REUNION: 'morado', LIMPIEZA: 'verde' }[tipo] ?? '';
  }

  nombreTipo(tipo: string): string {
    return { URGENTE: 'Urgente', REUNION: 'Reunión', LIMPIEZA: 'Limpieza', INFORMATIVO: 'Informativo' }[tipo] ?? tipo;
  }

  icono(tipo: string): string {
    return { RESPUESTA: 'chat', LIMPIEZA: 'cleaning_services', COMPRA: 'shopping_cart', BOLETA: 'receipt_long', INFORME: 'bar_chart', DESPENSA: 'kitchen', RESTRICCION: 'no_food', BASURA: 'delete', TURNO: 'event' }[tipo] ?? 'notifications';
  }

  ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
