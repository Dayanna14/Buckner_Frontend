import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { catchError, of } from 'rxjs';
import { Historialentregaservice } from '../../../services/historialentregaservice';
import { Revisionesservice } from '../../../services/revisionesservice';
import { HistorialEntregaDTO } from '../../../models/HistorialEntregaDTO';
import { RevisionItemDTO } from '../../../models/RevisionItemDTO';
import { EntregaDTO } from '../../../models/EntregaDTO';
import { textoError } from '../../../shared/usuarias-util';
import { chipEntrega, deISO, fechaHora, fotosDe, textoEntrega } from '../../../shared/limpieza-util';
import { DatosLimpieza, Milimpiezadatos, zonasDeTurno } from '../mi-limpieza.datos';
import { Ui } from '../../../shared/ui';

const TITULOS: Partial<Record<string, string>> = {
  PENDIENTE: 'Entregada', EN_REVISION: 'En revisión', OBSERVADA: 'Corrección pedida', CORREGIDA: 'Corregida',
  ACEPTADA: 'Aceptada', ACEPTADA_AUTOMATICA: 'Aceptada automáticamente', RECHAZADA: 'Rechazada',
};
const ICONOS: Partial<Record<string, string>> = {
  PENDIENTE: 'send', EN_REVISION: 'rate_review', OBSERVADA: 'report', CORREGIDA: 'build', ACEPTADA: 'task_alt', ACEPTADA_AUTOMATICA: 'smart_toy', RECHAZADA: 'cancel',
};

// Mockup 02_usuaria_11: Mi historial de entregas
@Component({
  selector: 'app-mihistorial',
  imports: [MatIconModule],
  templateUrl: './mihistorial.html',
  styleUrls: ['../../../shared/modulo.css', './mihistorial.css'],
})
export class Mihistorialcomponent implements OnInit {
  private readonly datos = inject(Milimpiezadatos);
  private readonly hS = inject(Historialentregaservice);
  private readonly rS = inject(Revisionesservice);
  private readonly ui = inject(Ui);
  readonly chip = chipEntrega;
  readonly textoEntrega = textoEntrega;
  readonly fechaHora = fechaHora;
  readonly fotosDe = fotosDe;
  readonly titulos = TITULOS;
  readonly iconos = ICONOS;

  d = signal<DatosLimpieza | null>(null);
  cargando = signal(true);
  sel = signal<number | null>(null);
  linea = signal<HistorialEntregaDTO[]>([]);
  revisiones = signal<RevisionItemDTO[]>([]);
  // Mis entregas o las que revisé
  vista = signal<'mias' | 'revisadas'>('mias');

  readonly entregas = computed(() => {
    const d = this.d();
    if (!d?.yo) return [];
    const mios = new Set(d.turnos.filter((t) => t.idUsuario === d.yo!.id).map((t) => t.idTurno));
    return d.entregas.filter((e) => (this.vista() === 'mias' ? mios.has(e.idTurno) : e.idRevisora === d.yo!.id))
      .sort((a, b) => (b.fechaEntrega ?? '').localeCompare(a.fechaEntrega ?? ''));
  });
  readonly entrega = computed(() => this.entregas().find((e) => e.idEntrega === this.sel()) ?? null);

  ngOnInit(): void {
    this.datos.cargar().subscribe({
      next: (d) => { this.d.set(d); this.cargando.set(false); this.elegir(this.entregas()[0]?.idEntrega ?? null); },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar tu historial.')); },
    });
  }

  cambiarVista(v: 'mias' | 'revisadas'): void {
    this.vista.set(v);
    this.elegir(this.entregas()[0]?.idEntrega ?? null);
  }

  elegir(id: number | null): void {
    this.sel.set(id);
    this.linea.set([]);
    this.revisiones.set([]);
    if (!id) return;
    this.hS.listarPorEntrega(id).pipe(catchError(() => of([]))).subscribe((l) => this.linea.set([...l].sort((a, b) => (a.fecha ?? '').localeCompare(b.fecha ?? ''))));
    this.rS.listarPorEntrega(id).pipe(catchError(() => of([]))).subscribe((r) => this.revisiones.set(r));
  }

  zonaDe(e: EntregaDTO): string {
    const d = this.d();
    if (!d) return '';
    const t = d.turnos.find((x) => x.idTurno === e.idTurno);
    return zonasDeTurno(t, d).map((z) => z.nombre).join(' y ') || 'Limpieza';
  }

  duenaDe(e: EntregaDTO): string {
    const d = this.d();
    const t = d?.turnos.find((x) => x.idTurno === e.idTurno);
    return d?.usuarias.find((u) => u.id === t?.idUsuario)?.apodo ?? '—';
  }

  revisoraDe(e: EntregaDTO): string {
    return this.d()?.usuarias.find((u) => u.id === e.idRevisora)?.apodo ?? 'la administrativa';
  }

  dia(v: string | null): string {
    return v ? deISO(v.slice(0, 10)).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : '';
  }

  item(id: number | null): string {
    return this.d()?.items.find((i) => i.idItem === id)?.descripcion ?? 'Ítem';
  }

  readonly observados = computed(() => this.revisiones().filter((r) => !r.cumplido));
}
