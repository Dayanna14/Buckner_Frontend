import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { EntregaLimpiezaInsertDTO } from '../../../models/EntregaLimpiezaInsertDTO';
import { EntregaLimpiezaListDTO } from '../../../models/EntregaLimpiezaListDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';
import { Reporteservice } from '../../../services/reporteservice';
import { Turnoservice } from '../../../services/turnoservice';
import { Usersservice } from '../../../services/usersservice';

// Un desacuerdo: la siguiente chica rechazó la zona 2 veces o más
interface Desacuerdo {
  turno: TurnoListDTO | undefined;
  idTurno: number;
  rechazos: number;
  ultima: EntregaLimpiezaListDTO | undefined; // la última entrega rechazada
}

@Component({
  selector: 'app-turnoentregascomponent',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './turnoentregascomponent.html',
  styleUrl: './turnoentregascomponent.css',
})
export class Turnoentregascomponent implements OnInit {
  lista: Desacuerdo[] = [];
  cargando: boolean = true;
  miId: number | null = null;

  @ViewChild('dialogResolver') dialogResolver!: TemplateRef<any>;

  constructor(
    private eS: Entregalimpiezaservice,
    private rS: Reporteservice,
    private tS: Turnoservice,
    private uS: Usersservice,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: u => { this.miId = u.id; } });
    this.listar();
  }

  listar(): void {
    forkJoin({
      desacuerdos: this.rS.desacuerdosLimpieza(),
      turnos: this.tS.list(),
      entregas: this.eS.list(),
    }).subscribe({
      next: ({ desacuerdos, turnos, entregas }) => {
        this.lista = desacuerdos.map(x => ({
          idTurno: x.idTurno,
          rechazos: x.rechazos,
          turno: turnos.find(t => t.idTurno === x.idTurno),
          ultima: entregas
            .filter(e => e.turnoIdTurno === x.idTurno && e.estado === 'RECHAZADA')
            .sort((a, b) => b.intento - a.intento)[0],
        }));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar las entregas', 'error');
      },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
  // Fecha y hora de ahora en Lima, como "AAAA-MM-DDTHH:mm:ss"
  ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  // La asistenta revisa la zona y da el caso por cerrado
  resolver(d: Desacuerdo): void {
    const e = d.ultima;
    if (!e) return;
    this.dialog.open(this.dialogResolver, { data: d, width: '460px' })
      .afterClosed()
      .subscribe(ok => {
        if (!ok) return;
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
          next: () => { this.notificar('Listo, el caso quedó resuelto', 'exito'); this.listar(); },
          error: err => this.notificar(err?.error?.message ?? 'No se pudo resolver', 'error'),
        });
      });
  }
}
