import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { EntregaLimpiezaListDTO } from '../../../models/EntregaLimpiezaListDTO';
import { EntregaLimpiezaInsertDTO } from '../../../models/EntregaLimpiezaInsertDTO';
import { Turnoservice } from '../../../services/turnoservice';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';
import { Reporteservice } from '../../../services/reporteservice';
import { Usersservice } from '../../../services/usersservice';

// Una zona de la semana con su última entrega
interface Tarjeta {
  turno: TurnoListDTO;
  ultima: EntregaLimpiezaListDTO | undefined;
  columna: 'SIN' | 'REVISAR' | 'RECHAZADA' | 'ACEPTADA';
}

// Un caso con 2 rechazos o más: decide la asistenta
interface Caso {
  turno: TurnoListDTO | undefined;
  rechazos: number;
  ultima: EntregaLimpiezaListDTO | undefined;
}

// Limpieza de la asistenta (igual al Figma): números de la semana, tablero por estado y "Para decidir".
// La tabla del CRUD sigue en /limpieza/listar (botón "Ver todos los turnos").
@Component({
  selector: 'app-turnotablerocomponent',
  imports: [DatePipe, DecimalPipe, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './turnotablerocomponent.html',
  styleUrl: './turnotablerocomponent.css',
})
export class Turnotablerocomponent implements OnInit {
  cargando: boolean = true;
  tarjetas: Tarjeta[] = [];
  casos: Caso[] = [];
  abierto: number = 0; // qué caso de "Para decidir" se ve completo
  miId: number | null = null;
  lunes: Date = new Date();
  domingo: Date = new Date();

  readonly columnas = [
    { clave: 'SIN', titulo: 'Sin entregar', color: 'celeste' },
    { clave: 'REVISAR', titulo: 'Por revisar', color: 'atencion' },
    { clave: 'RECHAZADA', titulo: 'Rechazadas', color: 'error' },
    { clave: 'ACEPTADA', titulo: 'Aceptadas', color: 'exito' },
  ] as const;

  constructor(
    private tS: Turnoservice,
    private eS: Entregalimpiezaservice,
    private rS: Reporteservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; } });
    const hoy = new Date();
    this.lunes = new Date(hoy);
    this.lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    this.domingo = new Date(this.lunes);
    this.domingo.setDate(this.lunes.getDate() + 6);
    this.cargar();
  }

  cargar(): void {
    const hoy = this.iso(new Date());
    forkJoin({
      turnos: this.tS.list(),
      entregas: this.eS.list(),
      desacuerdos: this.rS.desacuerdosLimpieza(),
    }).subscribe({
      next: ({ turnos, entregas, desacuerdos }) => {
        const ultimaDe = (idTurno: number, estado?: string) =>
          entregas
            .filter((e) => e.turnoIdTurno === idTurno && (!estado || e.estado === estado))
            .sort((a, b) => b.intento - a.intento)[0];

        this.tarjetas = turnos
          .filter((t) => t.tipo === 'ZONA' && t.fechaInicio <= hoy && t.fechaFin >= hoy)
          .map((t) => {
            const ultima = ultimaDe(t.idTurno);
            const e = ultima?.estado;
            const columna: Tarjeta['columna'] = !e ? 'SIN' : e === 'PENDIENTE' ? 'REVISAR' : e === 'RECHAZADA' ? 'RECHAZADA' : 'ACEPTADA';
            return { turno: t, ultima, columna };
          });

        this.casos = desacuerdos.map((d) => ({
          turno: turnos.find((t) => t.idTurno === d.idTurno),
          rechazos: d.rechazos,
          ultima: ultimaDe(d.idTurno, 'RECHAZADA'),
        }));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar la limpieza', 'error');
      },
    });
  }

  de(columna: string): Tarjeta[] {
    return this.tarjetas.filter((t) => t.columna === columna);
  }

  get aceptadas(): number { return this.de('ACEPTADA').length; }
  get porRevisar(): number { return this.de('REVISAR').length; }
  get rechazadas(): number { return this.de('RECHAZADA').length; }
  get intentosPromedio(): number {
    const con = this.tarjetas.filter((t) => t.ultima);
    return con.length ? con.reduce((s, t) => s + (t.ultima?.intento ?? 0), 0) / con.length : 0;
  }

  // Ícono según el nombre de la zona
  icono(nombre: string | null): string {
    const n = (nombre ?? '').toLowerCase();
    if (n.includes('baño')) return 'shower';
    if (n.includes('cocina')) return 'soup_kitchen';
    if (n.includes('patio') || n.includes('jard')) return 'yard';
    if (n.includes('sala')) return 'weekend';
    if (n.includes('lavander')) return 'local_laundry_service';
    if (n.includes('cuarto') || n.includes('dormi')) return 'bed';
    return 'cleaning_services';
  }

  detalle(t: Tarjeta): string {
    const quien = t.turno.usuarioApodo;
    switch (t.columna) {
      case 'SIN': return `${quien} · hasta el ${new DatePipe('es-PE').transform(t.turno.fechaFin, 'EEE d')}`;
      case 'REVISAR': return `${quien} · revisa ${t.ultima?.receptoraApodo}`;
      case 'RECHAZADA': return `${quien} · ${(t.ultima?.intento ?? 1) + 1}.º intento`;
      default: return t.ultima?.estado === 'RESUELTA_ADMIN' ? `${quien} · la aceptaste tú` : `${quien} · revisó ${t.ultima?.receptoraApodo}`;
    }
  }

  // La asistenta da la zona por buena (queda RESUELTA_ADMIN)
  aceptarComoEsta(c: Caso): void {
    const e = c.ultima;
    if (!e) return;
    const dto: EntregaLimpiezaInsertDTO = {
      idEntrega: e.idEntrega,
      turnoIdTurno: e.turnoIdTurno,
      receptoraId: e.receptoraId,
      intento: e.intento,
      estado: 'RESUELTA_ADMIN',
      fotoUrl: e.fotoUrl,
      fecha: e.fecha,
      fechaRevision: this.ahora(),
      comentario: e.comentario,
      adminResolvioId: this.miId,
    };
    this.eS.update(dto).subscribe({
      next: () => { this.notificar('Listo, la zona quedó aceptada ✦', 'exito'); this.cargar(); },
      error: (err) => this.notificar(err?.error?.message ?? 'No se pudo aceptar', 'error'),
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private iso(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  private ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${this.iso(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
