import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Resumencomponent } from './resumencomponent/resumencomponent';
import { Menucomponent } from '../menucomponent/menucomponent';
import { AvisoListDTO } from '../../models/AvisoListDTO';
import { EntregaLimpiezaListDTO } from '../../models/EntregaLimpiezaListDTO';
import { PlatoMenuListDTO } from '../../models/PlatoMenuListDTO';
import { TurnoListDTO } from '../../models/TurnoListDTO';
import { Loginservice } from '../../services/loginservice';
import { Usersservice } from '../../services/usersservice';
import { Turnoservice } from '../../services/turnoservice';
import { Entregalimpiezaservice } from '../../services/entregalimpiezaservice';
import { Platomenuservice } from '../../services/platomenuservice';
import { Avisoservice } from '../../services/avisoservice';

// Inicio único: la chica ve "Hoy" y la asistenta ve el "Resumen" (como el dashboard de Eco)
@Component({
  selector: 'app-iniciocomponent',
  imports: [Menucomponent, Resumencomponent, DatePipe, RouterLink, MatIconModule],
  templateUrl: './iniciocomponent.html',
  styleUrl: './iniciocomponent.css',
})
export class Iniciocomponent implements OnInit {
  private readonly auth = inject(Loginservice);
  private readonly uS = inject(Usersservice);
  private readonly tS = inject(Turnoservice);
  private readonly eS = inject(Entregalimpiezaservice);
  private readonly pmS = inject(Platomenuservice);
  private readonly aS = inject(Avisoservice);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly esAdmin = this.auth.hasAnyRole(['ADMIN']);
  readonly hoy = new Date();
  apodo = this.auth.getUsername();

  // "Hoy" de las chicas
  miZona: TurnoListDTO | null = null;
  miEntrega: EntregaLimpiezaListDTO | null = null; // la última entrega de mi zona
  porRevisar: EntregaLimpiezaListDTO[] = [];
  almuerzo: PlatoMenuListDTO | null = null;
  cocina: string = '';
  compras: TurnoListDTO | null = null;
  delegada: TurnoListDTO | null = null;
  aviso: AvisoListDTO | null = null;
  avisosNuevos: number = 0;

  // En computadora: la semana (lun-dom) con el plato y mis tareas de cada día
  semana: { fecha: string; dia: Date; plato: string; tareas: { icono: string; texto: string }[]; esHoy: boolean }[] = [];

  // Frase del día (cambia cada día, siempre la misma para todas)
  private readonly frases = [
    'Cada una cuida su parte y la casa brilla ✦',
    'Juntas hacemos que esta casa sea hogar.',
    'Un poquito cada día hace mucho.',
    'Hoy es un buen día para empezar de nuevo.',
    'Pedir ayuda también es ser fuerte.',
    'Lo que compartimos nos hace familia.',
    'Tu esfuerzo se nota, aunque nadie lo diga.',
    'Paso a paso también se llega lejos.',
    'Una casa ordenada es una mente tranquila.',
    'Sonríe: alguien cuenta contigo hoy.',
  ];
  get fraseDelDia(): string {
    const inicio = new Date(this.hoy.getFullYear(), 0, 0).getTime();
    const dia = Math.floor((this.hoy.getTime() - inicio) / 86400000);
    return this.frases[dia % this.frases.length];
  }

  ngOnInit(): void {
    this.uS.yo().subscribe({
      next: (yo) => {
        this.apodo = yo.apodo || this.apodo;
        this.cdr.detectChanges();
        if (!this.esAdmin) this.cargarHoy(yo.id ?? 0);
      },
      error: () => {},
    });
  }

  private cargarHoy(miId: number): void {
    const hoy = this.fecha();
    const vigente = (t: TurnoListDTO) => t.fechaInicio <= hoy && t.fechaFin >= hoy;
    forkJoin({
      turnos: this.tS.list(),
      revisar: this.eS.porRevisar(miId),
      platos: this.pmS.listarPorFecha(hoy),
      avisos: this.aS.listarRecientes(),
      nuevos: this.aS.noLeidos(miId),
    }).subscribe({
      next: ({ turnos, revisar, platos, avisos, nuevos }) => {
        const deHoy = turnos.filter(vigente);
        this.miZona = deHoy.find((t) => t.tipo === 'ZONA' && t.usuarioId === miId) ?? null;
        this.compras = deHoy.find((t) => t.tipo === 'COMPRAS') ?? null;
        this.delegada = deHoy.find((t) => t.tipo === 'DELEGADA') ?? null;
        this.cocina = deHoy.find((t) => t.tipo === 'COCINA')?.usuarioApodo ?? '';
        this.porRevisar = revisar;
        this.almuerzo = platos[0] ?? null;
        this.aviso = avisos[0] ?? null;
        this.avisosNuevos = nuevos.length;
        this.armarSemana(turnos.filter((t) => t.usuarioId === miId));
        if (this.almuerzo) {
          this.pmS.listarPorMenu(this.almuerzo.menuIdMenu).subscribe({
            next: (todos) => {
              for (const d of this.semana) d.plato = todos.find((p) => p.fecha === d.fecha)?.platoNombre ?? '';
              this.cdr.detectChanges();
            },
            error: () => {},
          });
        }
        this.cdr.detectChanges();
        if (this.miZona) {
          this.eS.historialDeTurno(this.miZona.idTurno).subscribe({
            next: (h) => {
              this.miEntrega = h[h.length - 1] ?? null;
              this.cdr.detectChanges();
            },
          });
        }
      },
      error: () => {},
    });
  }

  // Ya entregó la zona y está esperando o ya se la aceptaron
  get zonaEntregada(): boolean {
    const e = this.miEntrega?.estado;
    return e === 'PENDIENTE' || e === 'ACEPTADA' || e === 'RESUELTA_ADMIN';
  }

  get estadoZona(): string {
    switch (this.miEntrega?.estado) {
      case 'PENDIENTE': return 'Entregada · esperando revisión';
      case 'ACEPTADA':
      case 'RESUELTA_ADMIN': return '¡Aceptada! ✦';
      case 'RECHAZADA': return 'Te pidieron corregir algo';
      default: return 'Pendiente de entregar';
    }
  }

  get saludoHora(): string {
    const h = this.hoy.getHours();
    if (h < 12) return 'Buenos días';
    if (h < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }

  // Fecha de hoy en Lima, como "AAAA-MM-DD"
  // Lunes a domingo de esta semana, con lo que me toca cada día
  private armarSemana(mios: TurnoListDTO[]): void {
    const p = (n: number) => String(n).padStart(2, '0');
    const iso = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const lunes = new Date(this.hoy);
    lunes.setDate(this.hoy.getDate() - ((this.hoy.getDay() + 6) % 7));
    const iconos: Record<string, string> = { COCINA: 'restaurant', COMPRAS: 'shopping_cart', BASURA: 'delete' };
    this.semana = Array.from({ length: 7 }, (_, i) => {
      const dia = new Date(lunes);
      dia.setDate(lunes.getDate() + i);
      const f = iso(dia);
      const tareas: { icono: string; texto: string }[] = [];
      for (const t of mios) {
        if (t.tipo === 'ZONA' && t.fechaFin === f) tareas.push({ icono: 'cleaning_services', texto: 'Entregas ' + (t.zonaNombre ?? 'tu zona') });
        else if (iconos[t.tipo] && t.fechaInicio <= f && t.fechaFin >= f) tareas.push({ icono: iconos[t.tipo], texto: t.tipo.charAt(0) + t.tipo.slice(1).toLowerCase() });
      }
      return { fecha: f, dia, plato: '', tareas, esHoy: f === this.fecha() };
    });
  }

  private fecha(): string {
    const d = this.hoy;
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
