import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Observable, catchError, forkJoin, of, switchMap } from 'rxjs';
import { Entregasservice } from '../../../services/entregasservice';
import { Revisionesservice } from '../../../services/revisionesservice';
import { Historialentregaservice } from '../../../services/historialentregaservice';
import { EntregaDTO } from '../../../models/EntregaDTO';
import { ItemRevisionDTO } from '../../../models/ItemRevisionDTO';
import { RevisionItemDTO } from '../../../models/RevisionItemDTO';
import { iniciales, textoError } from '../../../shared/usuarias-util';
import { ahoraLocal, chipEntrega, fechaHora, fotosDe, textoEntrega } from '../../../shared/limpieza-util';
import { DatosLimpieza, Milimpiezadatos, zonasDeTurno } from '../mi-limpieza.datos';
import { registrarHistorial } from '../turnos.config';
import { Ui } from '../../../shared/ui';
import { Notificacionesservice } from '../../../services/notificacionesservice';

interface Marca { cumplido: boolean | null; observacion: string; }

// Mockup 02_usuaria_04: Revisar la entrega de una compañera
@Component({
  selector: 'app-revisarentrega',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './revisarentrega.html',
  styleUrls: ['../../../shared/modulo.css', './revisarentrega.css'],
})
export class Revisarentregacomponent implements OnInit {
  private readonly datos = inject(Milimpiezadatos);
  private readonly eS = inject(Entregasservice);
  private readonly rS = inject(Revisionesservice);
  private readonly hS = inject(Historialentregaservice);
  private readonly ui = inject(Ui);
  private readonly nS = inject(Notificacionesservice);
  readonly iniciales = iniciales;
  readonly chip = chipEntrega;
  readonly textoEntrega = textoEntrega;
  readonly fechaHora = fechaHora;
  readonly fotosDe = fotosDe;

  d = signal<DatosLimpieza | null>(null);
  cargando = signal(true);
  sel = signal<number | null>(null);
  revisiones = signal<RevisionItemDTO[]>([]);
  marcas = signal<Record<number, Marca>>({});
  comentario = '';
  guardando = signal(false);
  error = signal<string | null>(null);
  ahora = signal(Date.now());
  fotoGrande = signal<string | null>(null);

  // Me tocan: pendientes, o corregidas después de mi revisión
  readonly porRevisar = computed(() => {
    const d = this.d();
    if (!d?.yo) return [];
    return d.entregas.filter((e) => e.idRevisora === d.yo!.id && (['PENDIENTE', 'EN_REVISION'].includes(e.estadoRevision)
      || (e.estadoRevision === 'OBSERVADA' && !!e.fechaRevision && (e.fechaEntrega ?? '') > e.fechaRevision)))
      .sort((a, b) => (a.fechaLimiteRevision ?? '').localeCompare(b.fechaLimiteRevision ?? ''));
  });
  readonly entrega = computed(() => this.porRevisar().find((e) => e.idEntrega === this.sel()) ?? null);
  readonly turno = computed(() => this.d()?.turnos.find((t) => t.idTurno === this.entrega()?.idTurno) ?? null);
  readonly duena = computed(() => this.d()?.usuarias.find((u) => u.id === this.turno()?.idUsuario) ?? null);
  readonly zonas = computed(() => (this.d() ? zonasDeTurno(this.turno(), this.d()!) : []));
  readonly items = computed<ItemRevisionDTO[]>(() => {
    const ids = this.zonas().map((z) => z.idZona);
    return (this.d()?.items ?? []).filter((i) => i.activo && ids.includes(i.idZona));
  });

  readonly faltan = computed(() => this.items().filter((i) => this.marcas()[i.idItem!]?.cumplido == null).length);
  readonly fallaObligatorio = computed(() => this.items().some((i) => i.obligatorio && this.marcas()[i.idItem!]?.cumplido === false));
  readonly fallaOpcional = computed(() => this.items().some((i) => !i.obligatorio && this.marcas()[i.idItem!]?.cumplido === false));

  readonly restante = computed(() => {
    const lim = this.entrega()?.fechaLimiteRevision;
    if (!lim) return null;
    const ms = Math.max(0, new Date(lim).getTime() - this.ahora());
    return { horas: Math.floor(ms / 3600000), min: Math.floor((ms % 3600000) / 60000), vencido: ms === 0 };
  });

  constructor() {
    const id = setInterval(() => this.ahora.set(Date.now()), 30000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.datos.cargar().subscribe({
      next: (d) => {
        this.d.set(d);
        this.cargando.set(false);
        const primera = this.porRevisar()[0];
        this.elegir(primera?.idEntrega ?? null);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar.')); },
    });
  }

  elegir(id: number | null): void {
    this.sel.set(id);
    this.error.set(null);
    this.comentario = '';
    this.marcas.set({});
    this.revisiones.set([]);
    if (!id) return;
    this.rS.listarPorEntrega(id).pipe(catchError(() => of([]))).subscribe((r) => {
      this.revisiones.set(r);
      const m: Record<number, Marca> = {};
      for (const x of r) m[x.idItem!] = { cumplido: x.cumplido, observacion: x.observacion ?? '' };
      this.marcas.set(m);
    });
  }

  nombreZona(id: number | null): string {
    return this.zonas().find((z) => z.idZona === id)?.nombre ?? '';
  }

  duenaDe(e: EntregaDTO): string {
    const t = this.d()?.turnos.find((x) => x.idTurno === e.idTurno);
    return this.d()?.usuarias.find((u) => u.id === t?.idUsuario)?.apodo ?? '—';
  }

  marca(i: ItemRevisionDTO): Marca {
    return this.marcas()[i.idItem!] ?? { cumplido: null, observacion: '' };
  }

  poner(i: ItemRevisionDTO, cumplido: boolean): void {
    this.marcas.update((m) => ({ ...m, [i.idItem!]: { cumplido, observacion: cumplido ? '' : (m[i.idItem!]?.observacion ?? '') } }));
  }

  escribir(i: ItemRevisionDTO, texto: string): void {
    this.marcas.update((m) => ({ ...m, [i.idItem!]: { cumplido: false, observacion: texto } }));
  }

  todoCumple(): void {
    const m: Record<number, Marca> = {};
    for (const i of this.items()) m[i.idItem!] = { cumplido: true, observacion: '' };
    this.marcas.set(m);
  }

  // Guarda cada punto (crea o actualiza) y luego la decisión
  decidir(estado: 'ACEPTADA' | 'OBSERVADA'): void {
    this.error.set(null);
    const e = this.entrega();
    const d = this.d();
    if (!e || !d) return;
    if (!this.items().length) { this.error.set('La zona no tiene checklist: avísale a la administrativa.'); return; }
    if (this.faltan()) { this.error.set(`Falta revisar ${this.faltan()} punto(s).`); return; }
    const sinTexto = this.items().find((i) => this.marca(i).cumplido === false && !this.marca(i).observacion.trim());
    if (sinTexto) { this.error.set(`Escribe qué faltó en "${sinTexto.descripcion}".`); return; }
    if (this.items().some((i) => this.marca(i).observacion.length > 255)) { this.error.set('Cada observación puede tener hasta 255 caracteres.'); return; }
    if (estado === 'ACEPTADA' && this.fallaObligatorio()) { this.error.set('Hay un punto obligatorio que no cumple: pide una corrección.'); return; }
    if (estado === 'OBSERVADA' && !this.fallaObligatorio() && !this.fallaOpcional()) { this.error.set('Todo cumple: acepta la entrega.'); return; }
    if (this.comentario.length > 255) { this.error.set('El comentario puede tener hasta 255 caracteres.'); return; }

    const pasos: Observable<unknown>[] = this.items().map((i) => {
      const m = this.marca(i);
      const previa = this.revisiones().find((r) => r.idItem === i.idItem);
      const obs = m.observacion.trim() || null;
      if (previa) return previa.cumplido === m.cumplido && (previa.observacion ?? null) === obs ? of(null) : this.rS.update({ ...previa, cumplido: !!m.cumplido, observacion: obs });
      return this.rS.insert({ idRevisionItem: null, cumplido: !!m.cumplido, observacion: obs, idEntrega: e.idEntrega, idItem: i.idItem });
    });
    const fallas = this.items().filter((i) => this.marca(i).cumplido === false).map((i) => `${i.descripcion}: ${this.marca(i).observacion.trim()}`).join('. ');
    const comentario = (this.comentario.trim() || fallas).slice(0, 255) || null;
    const anterior = e.estadoRevision;
    this.guardando.set(true);
    forkJoin(pasos.length ? pasos : [of(null)]).pipe(
      switchMap(() => this.eS.update({
        ...e, estadoRevision: estado, observacionRevision: comentario, fechaRevision: ahoraLocal(),
        tipoAceptacion: estado === 'ACEPTADA' ? 'EXPRESA' : null, fechaLimiteCorreccion: estado === 'OBSERVADA' ? ahoraLocal(24) : null,
      })),
      switchMap((g) => registrarHistorial(this.hS, g.idEntrega!, anterior, estado, d.yo?.id ?? null, comentario ?? (estado === 'ACEPTADA' ? 'Aceptada.' : 'Pidió corrección.'))),
    ).subscribe({
      next: () => {
        this.guardando.set(false);
        const nombre = this.duena()?.apodo ?? 'tu compañera';
        this.nS.avisar(this.duena()?.id, 'ENTREGA', estado === 'ACEPTADA'
          ? `${d.yo?.apodo ?? 'Tu revisora'} aceptó tu limpieza.${comentario ? ' ' + comentario : ''}`
          : `${d.yo?.apodo ?? 'Tu revisora'} te pidió corregir tu limpieza: ${comentario ?? ''}. Tienes 24 h.`, e.idEntrega).subscribe();
        this.ui.exito(estado === 'ACEPTADA' ? `Aceptaste la entrega de ${nombre}.` : `Le pediste a ${nombre} que corrija. Tiene 24 h.`);
        this.cargar();
      },
      error: (err) => { this.guardando.set(false); this.error.set(textoError(err, 'No se pudo guardar la revisión.')); },
    });
  }

  dosDigitos(n: number): string {
    return String(n).padStart(2, '0');
  }
}
