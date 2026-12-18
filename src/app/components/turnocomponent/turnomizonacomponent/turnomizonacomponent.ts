import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { ItemRevisionZonaListDTO } from '../../../models/ItemRevisionZonaListDTO';
import { EntregaLimpiezaInsertDTO } from '../../../models/EntregaLimpiezaInsertDTO';
import { EntregaLimpiezaListDTO } from '../../../models/EntregaLimpiezaListDTO';
import { Turnoservice } from '../../../services/turnoservice';
import { Zonaservice } from '../../../services/zonaservice';
import { Itemrevisionzonaservice } from '../../../services/itemrevisionzonaservice';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';
import { Usersservice } from '../../../services/usersservice';

// Mi zona: la chica marca cada punto y entrega su zona a la siguiente del circuito
import { Subirfotocomponent } from '../../subirfotocomponent/subirfotocomponent';
import { Cloudinaryservice } from '../../../services/cloudinaryservice';
import { Cargandocomponent } from '../../cargandocomponent/cargandocomponent';
import { celebrar } from '../../../utils/celebrar';

@Component({
  selector: 'app-turnomizonacomponent',
  imports: [Cargandocomponent, Subirfotocomponent, DatePipe, FormsModule, RouterLink, MatIconModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSnackBarModule],
  templateUrl: './turnomizonacomponent.html',
  styleUrl: './turnomizonacomponent.css',
})
export class Turnomizonacomponent implements OnInit {
  miId: number = 0;
  turno: TurnoListDTO | null = null;
  items: ItemRevisionZonaListDTO[] = [];
  marcados = new Set<number>();
  entregas: EntregaLimpiezaListDTO[] = [];
  // Quién recibe: la chica que tiene la siguiente zona del circuito
  receptora: { id: number; apodo: string } | null = null;
  fotoUrl: string = '';
  cargando: boolean = true;
  enviando: boolean = false;

  constructor(
    public cloud: Cloudinaryservice,
    private tS: Turnoservice,
    private zS: Zonaservice,
    private irS: Itemrevisionzonaservice,
    private eS: Entregalimpiezaservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({
      next: yo => {
        this.miId = yo.id ?? 0;
        this.cargar();
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  cargar(): void {
    const hoy = this.hoy();
    forkJoin({
      mios: this.tS.misTurnos(this.miId),
      todos: this.tS.list(),
      zonas: this.zS.listarActivas(),
    }).subscribe({
      next: ({ mios, todos, zonas }) => {
        this.turno = mios.find(t => t.tipo === 'ZONA' && t.fechaInicio <= hoy && t.fechaFin >= hoy) ?? null;
        if (this.turno && this.turno.zonaIdZona) {
          // La siguiente zona según el orden del circuito
          const orden = [...zonas].sort((a, b) => a.orden - b.orden);
          const i = orden.findIndex(z => z.idZona === this.turno!.zonaIdZona);
          const siguiente = orden.length > 1 ? orden[(i + 1) % orden.length] : null;
          const suTurno = todos.find(t => t.tipo === 'ZONA' && t.zonaIdZona === siguiente?.idZona
            && t.fechaInicio <= hoy && t.fechaFin >= hoy);
          this.receptora = suTurno ? { id: suTurno.usuarioId, apodo: suTurno.usuarioApodo } : null;
          forkJoin({
            items: this.irS.listarPorZona(this.turno.zonaIdZona),
            entregas: this.eS.historialDeTurno(this.turno.idTurno),
          }).subscribe({
            next: ({ items, entregas }) => {
              this.items = [...items].sort((a, b) => a.orden - b.orden);
              this.entregas = entregas;
              this.cargando = false;
              this.cdr.detectChanges();
            },
          });
        } else {
          this.cargando = false;
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar tu zona', 'error');
      },
    });
  }

  marcar(item: ItemRevisionZonaListDTO): void {
    if (this.marcados.has(item.idItem)) this.marcados.delete(item.idItem);
    else {
      this.marcados.add(item.idItem);
      if (this.marcados.size === this.items.length) {
        celebrar();
        this.notificar('¡Todo listo! Ya puedes entregar tu zona ✦', 'exito');
      }
    }
  }

  get porcentaje(): number {
    return this.items.length ? Math.round((this.marcados.size / this.items.length) * 100) : 0;
  }

  get ultima(): EntregaLimpiezaListDTO | undefined {
    return this.entregas[this.entregas.length - 1];
  }

  // Ya entregó y está esperando, o ya se la aceptaron
  get yaEntregada(): boolean {
    const e = this.ultima?.estado;
    return e === 'PENDIENTE' || e === 'ACEPTADA' || e === 'RESUELTA_ADMIN';
  }

  get puedeEntregar(): boolean {
    return !!this.turno && !!this.receptora && this.items.length > 0
      && this.marcados.size === this.items.length && !this.yaEntregada && !this.enviando;
  }

  entregar(): void {
    if (!this.puedeEntregar || !this.turno || !this.receptora) return;
    const dto: EntregaLimpiezaInsertDTO = {
      idEntrega: 0,
      turnoIdTurno: this.turno.idTurno,
      receptoraId: this.receptora.id,
      intento: this.entregas.length + 1,
      estado: 'PENDIENTE',
      fotoUrl: this.fotoUrl.trim() || null,
      fecha: this.ahora(),
      fechaRevision: null,
      comentario: null,
      adminResolvioId: null,
    };
    this.enviando = true;
    this.eS.insert(dto).subscribe({
      next: e => {
        this.enviando = false;
        this.entregas = [...this.entregas, e];
        celebrar();
        this.notificar(`Listo, ${this.receptora!.apodo} va a revisar tu zona`, 'exito');
        this.cdr.detectChanges();
      },
      error: err => {
        this.enviando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo entregar', 'error');
      },
    });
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
