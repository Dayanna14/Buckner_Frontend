import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { RouterLink } from '@angular/router';
import { DatosMenu, Menudatos } from '../menu.datos';
import { agrupar, diaCorto, diaLargo, diaMes, diasDeSemana, iconoProteina, lunesDe, semanaTexto, sumarDias } from '../cocina-util';
import { hoyISO, textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { Turnosservice } from '../../../services/turnosservice';
import { Excepcionservice } from '../../../services/excepcionservice';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { ExcepcionTurnoDTO } from '../../../models/ExcepcionTurnoDTO';
import { cocineraDe } from '../cocinera-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';
import { videoDe } from '../videos-util';
import { Videocomponent } from '../../videocomponent/videocomponent';

// Mockup 02_usuaria_07: Menú de la semana (lo que ve toda la casa cuando el menú está publicado)
@Component({
  selector: 'app-menusemana',
  imports: [Videocomponent, Mascotacomponent, MatIconModule, RouterLink],
  templateUrl: './menusemana.html',
  styleUrl: './menusemana.css',
})
export class Menusemanacomponent implements OnInit {
  // Link al video de cómo se prepara (si el plato tiene)
  readonly video = videoDe;
  private readonly datosS = inject(Menudatos);
  private readonly ui = inject(Ui);
  private readonly tS = inject(Turnosservice);
  private readonly xS = inject(Excepcionservice);
  readonly hoy = hoyISO();
  readonly diaCorto = diaCorto;
  readonly diaLargo = diaLargo;
  readonly icono = iconoProteina;

  cargando = signal(true);
  datos = signal<DatosMenu | null>(null);
  turnos = signal<TurnoDTO[]>([]);
  cambios = signal<ExcepcionTurnoDTO[]>([]);
  lunes = signal(lunesDe());
  fechaSel = signal(this.hoy);

  readonly domingo = computed(() => sumarDias(this.lunes(), 6));
  readonly semana = computed(() => semanaTexto(this.lunes(), this.domingo()));
  readonly menu = computed(() => this.datos()?.menus.find((m) => m.estado === 'PUBLICADO' && m.fechaInicio <= this.domingo() && m.fechaFin >= this.lunes()) ?? null);
  readonly dias = computed(() => {
    const d = this.datos(), m = this.menu();
    return diasDeSemana(this.lunes()).map((fecha) => ({ fecha, pm: d && m ? d.platosMenu.find((x) => x.idMenu === m.idMenuSemanal && x.fecha === fecha) ?? null : null }));
  });
  // Quién cocina cada día de la semana que se está viendo
  readonly cocineras = computed(() => {
    const u = this.datos()?.usuarias ?? [];
    return new Map(diasDeSemana(this.lunes()).map((f) => [f, cocineraDe(f, this.turnos(), u, this.cambios(), yoDe(u)?.id)] as [string, string]));
  });
  readonly hayCocineras = computed(() => [...this.cocineras().values()].some(Boolean));
  readonly sel = computed(() => this.dias().find((d) => d.fecha === this.fechaSel()) ?? this.dias()[0]);
  readonly ingredientes = computed(() => {
    const v = this.sel().pm?.idVersion;
    return v ? (this.datos()?.ingredientes ?? []).filter((i) => i.idVersion === v).map((i) => i.nombreProducto).join(', ') : '';
  });
  readonly aprobadoEl = computed(() => {
    const id = this.menu()?.idMenuSemanal;
    const a = (this.datos()?.aprobaciones ?? []).filter((x) => id && x.idMenuSemanal === id && x.estado === 'APROBADO').sort((x, y) => (y.fecha ?? '').localeCompare(x.fecha ?? ''))[0];
    return !a ? '' : diaMes(a.fecha) === 'hoy' ? 'hoy' : `el ${diaMes(a.fecha)}`;
  });

  // Mis restricciones y qué se hace por cada una esta semana
  readonly misRestricciones = computed(() => {
    const d = this.datos();
    if (!d) return [];
    const yo = yoDe(d.usuarias);
    const mias = d.restricciones.filter((r) => !!yo && r.idUsuario === yo.id && r.activa !== false);
    const ch = this.datosS.choques(d);
    return agrupar(mias).map((g) => {
      const platos = this.dias().flatMap((x) => {
        const pm = x.pm;
        if (!pm || !ch.deVersion(pm.idVersion).some((r) => g.ids.includes(r.idRestriccion))) return [];
        return [{ fecha: x.fecha, plato: pm.nombrePlato, alternativa: d.atenciones.find((a) => a.idPlatoMenu === pm.idPlatoMenu && g.ids.includes(a.idRestriccion!))?.alternativa ?? '' }];
      });
      return { descripcion: g.descripcion, platos, pendiente: platos.some((p) => !p.alternativa) };
    });
  });

  ngOnInit(): void {
    // Si esto falla, el menú se ve igual, solo que sin los nombres
    forkJoin({
      t: this.tS.list().pipe(catchError(() => of([] as TurnoDTO[]))),
      c: this.xS.list().pipe(catchError(() => of([] as ExcepcionTurnoDTO[]))),
    }).subscribe(({ t, c }) => { this.turnos.set(t); this.cambios.set(c); });
    this.datosS.cargar().subscribe({
      next: (d) => { this.datos.set(d); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar el menú.')); },
    });
  }

  mover(n: number): void {
    this.lunes.set(sumarDias(this.lunes(), n * 7));
    this.fechaSel.set(this.hoy >= this.lunes() && this.hoy <= this.domingo() ? this.hoy : this.lunes());
  }

  // Compartir el menú por WhatsApp (o la app que ella elija en el celular)
  textoMenu(): string {
    const l = [`🍽️ Menú de RedBeca · semana ${this.semana()}`, ''];
    for (const d of this.dias()) {
      if (!d.pm) continue;
      const v = this.video(d.pm.nombrePlato);
      l.push(`• ${this.diaLargo(d.fecha)}: ${d.pm.nombrePlato}` + (v ? ` (receta: ${v.link})` : ''));
    }
    return l.join('\n');
  }

  async compartir(): Promise<void> {
    const text = this.textoMenu();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Menú de la semana', text }); return; }
      catch (e) { if ((e as DOMException)?.name === 'AbortError') return; }
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
}
