import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { ElegibleDelegadaDTO } from '../../../models/ElegibleDelegadaDTO';
import { PropuestaDelegacionListDTO } from '../../../models/PropuestaDelegacionListDTO';
import { PropuestaDelegacionInsertDTO } from '../../../models/PropuestaDelegacionInsertDTO';
import { Propuestadelegacionservice } from '../../../services/propuestadelegacionservice';
import { Usersservice } from '../../../services/usersservice';
import { Ui } from '../../../services/uiservice';

// Sorteo de delegada (RF-17, RF-18, RF-19 y RF-143): elegibles, sorteo y decisión del equipo técnico
@Component({
  selector: 'app-sorteocomponent',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './sorteocomponent.html',
  styleUrl: './sorteocomponent.css',
})
export class Sorteocomponent implements OnInit {
  elegibles = signal<ElegibleDelegadaDTO[]>([]);
  propuestas = signal<PropuestaDelegacionListDTO[]>([]);
  readonly pendiente = computed(() => this.propuestas().find((x) => x.estado === 'PENDIENTE') ?? null);
  readonly prioritarias = computed(() => this.elegibles().filter((e) => e.prioritaria).length);
  nota: string = '';
  motivo: string = '';
  miNombre: string = '';
  sorteando = signal(false);
  guardando = signal(false);
  cargando = signal(true);

  constructor(
    private pS: Propuestadelegacionservice,
    private uS: Usersservice,
    private router: Router,
    private ui: Ui,
  ) {}

  ngOnInit(): void {
    this.uS.yo().pipe(catchError(() => of(null))).subscribe((yo) => { this.miNombre = yo ? yo.apodo || yo.username : ''; });
    this.listar();
  }

  listar(): void {
    forkJoin({
      e: this.pS.listarElegibles().pipe(catchError(() => of([] as ElegibleDelegadaDTO[]))),
      p: this.pS.list().pipe(catchError(() => of([] as PropuestaDelegacionListDTO[]))),
    }).subscribe(({ e, p }) => {
      this.elegibles.set([...e].sort((a, b) => Number(b.prioritaria) - Number(a.prioritaria) || a.vecesDelegada - b.vecesDelegada));
      this.propuestas.set([...p].sort((a, b) => b.fechaPropuesta.localeCompare(a.fechaPropuesta)));
      this.cargando.set(false);
    });
  }

  sortear(): void {
    this.sorteando.set(true);
    this.pS.sortear(this.nota.trim() || null).subscribe({
      next: (p) => { this.sorteando.set(false); this.nota = ''; this.ui.exito(`Salió ${p.apodoCandidata}`); this.listar(); },
      error: (e) => { this.sorteando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo sortear'); },
    });
  }

  decidir(estado: 'APROBADA' | 'RECHAZADA'): void {
    const p = this.pendiente();
    if (!p) return;
    if (estado === 'RECHAZADA' && !this.motivo.trim()) { this.ui.error('Escribe por qué la rechazas'); return; }
    const obj = new PropuestaDelegacionInsertDTO();
    obj.idPropuesta = p.idPropuesta;
    obj.estado = estado;
    obj.observacion = this.motivo.trim() || null;
    obj.decididoPor = this.miNombre;
    this.guardando.set(true);
    this.pS.update(obj).subscribe({
      next: () => {
        this.guardando.set(false); this.motivo = '';
        if (estado === 'APROBADA') {
          this.ui.exito(`${p.apodoCandidata} aprobada. Ahora programa su periodo.`);
          this.router.navigate(['/delegadas/resumen'], { queryParams: { candidata: p.idCandidata } });
        } else {
          this.ui.exito('Candidata rechazada. Puedes sortear de nuevo.');
          this.listar();
        }
      },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
    });
  }

  anular(): void {
    const p = this.pendiente();
    if (!p) return;
    this.pS.delete(p.idPropuesta).subscribe({
      next: () => { this.ui.exito('Sorteo anulado'); this.listar(); },
      error: (e) => this.ui.error(e?.error?.message ?? 'No se pudo anular'),
    });
  }

  fecha(f: string | null): string {
    return f ? new Date(f).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  }

  iniciales(n: string): string {
    return (n ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';
  }
}
