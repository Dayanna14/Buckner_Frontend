import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { EntregaLimpiezaInsertDTO } from '../../../models/EntregaLimpiezaInsertDTO';
import { EntregaLimpiezaListDTO } from '../../../models/EntregaLimpiezaListDTO';
import { ItemRevisionZonaListDTO } from '../../../models/ItemRevisionZonaListDTO';
import { RevisionItemInsertDTO } from '../../../models/RevisionItemInsertDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';
import { Itemrevisionzonaservice } from '../../../services/itemrevisionzonaservice';
import { Revisionitemservice } from '../../../services/revisionitemservice';
import { Turnoservice } from '../../../services/turnoservice';
import { Usersservice } from '../../../services/usersservice';
import { Cargandocomponent } from '../../cargandocomponent/cargandocomponent';
import { celebrar } from '../../../utils/celebrar';

// Revisar: la chica que recibe la zona revisa los mismos puntos y acepta o pide corregir
@Component({
  selector: 'app-turnoporrecibircomponent',
  imports: [Cargandocomponent, DatePipe, FormsModule, RouterLink, MatIconModule, MatFormFieldModule, MatInputModule, MatSnackBarModule],
  templateUrl: './turnoporrecibircomponent.html',
  styleUrl: './turnoporrecibircomponent.css',
})
export class Turnoporrecibircomponent implements OnInit {
  pendientes: EntregaLimpiezaListDTO[] = [];
  actual: EntregaLimpiezaListDTO | null = null;
  turno: TurnoListDTO | null = null;
  items: ItemRevisionZonaListDTO[] = [];
  respuestas = new Map<number, boolean>(); // idItem -> está bien
  comentario: string = '';
  cargando: boolean = true;
  enviando: boolean = false;

  constructor(
    private eS: Entregalimpiezaservice,
    private tS: Turnoservice,
    private irS: Itemrevisionzonaservice,
    private rS: Revisionitemservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({
      next: yo => {
        this.eS.porRevisar(yo.id ?? 0).subscribe({
          next: data => {
            this.pendientes = data;
            this.abrir(data[0] ?? null);
          },
          error: () => { this.cargando = false; this.cdr.detectChanges(); },
        });
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  abrir(e: EntregaLimpiezaListDTO | null): void {
    this.actual = e;
    this.respuestas.clear();
    this.comentario = '';
    if (!e) {
      this.cargando = false;
      this.cdr.detectChanges();
      return;
    }
    this.tS.listId(e.turnoIdTurno).subscribe({
      next: t => {
        this.turno = t;
        this.irS.listarPorZona(t.zonaIdZona ?? 0).subscribe({
          next: items => {
            this.items = [...items].sort((a, b) => a.orden - b.orden);
            this.cargando = false;
            this.cdr.detectChanges();
          },
        });
      },
    });
  }

  responder(item: ItemRevisionZonaListDTO, ok: boolean): void {
    this.respuestas.set(item.idItem, ok);
  }

  get todasRespondidas(): boolean {
    return this.items.length > 0 && this.items.every(i => this.respuestas.has(i.idItem));
  }

  get fallas(): ItemRevisionZonaListDTO[] {
    return this.items.filter(i => this.respuestas.get(i.idItem) === false);
  }

  terminar(aceptar: boolean): void {
    const e = this.actual;
    if (!e || !this.todasRespondidas || this.enviando) return;
    const revisiones = this.items.map(i => {
      const r: RevisionItemInsertDTO = { idRevision: 0, entregaIdEntrega: e.idEntrega, itemIdItem: i.idItem, ok: this.respuestas.get(i.idItem)! };
      return this.rS.insert(r);
    });
    // Si pide corregir y no escribió nada, se manda lo que falta
    const comentario = this.comentario.trim() || (aceptar ? null : 'Falta: ' + this.fallas.map(f => f.descripcion).join(', '));
    const dto: EntregaLimpiezaInsertDTO = {
      idEntrega: e.idEntrega,
      turnoIdTurno: e.turnoIdTurno,
      receptoraId: e.receptoraId,
      intento: e.intento,
      estado: aceptar ? 'ACEPTADA' : 'RECHAZADA',
      fotoUrl: e.fotoUrl,
      fecha: e.fecha,
      fechaRevision: this.ahora(),
      comentario,
      adminResolvioId: null,
    };
    this.enviando = true;
    forkJoin(revisiones).subscribe({
      next: () => {
        this.eS.update(dto).subscribe({
          next: () => {
            this.enviando = false;
            if (aceptar) celebrar();
            this.notificar(aceptar ? 'Aceptaste la zona. ¡Gracias!' : 'Listo, le avisamos qué falta', 'exito');
            this.pendientes = this.pendientes.filter(p => p.idEntrega !== e.idEntrega);
            this.abrir(this.pendientes[0] ?? null);
          },
          error: err => this.fallo(err),
        });
      },
      error: err => this.fallo(err),
    });
  }

  private fallo(err: any): void {
    this.enviando = false;
    this.cdr.detectChanges();
    this.notificar(err?.error?.message ?? 'No se pudo guardar la revisión', 'error');
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'center', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
  // Fecha de hoy en Lima, como "AAAA-MM-DD"
  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  // Fecha y hora de ahora, como "AAAA-MM-DDTHH:mm:ss"
  ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${this.hoy()}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
