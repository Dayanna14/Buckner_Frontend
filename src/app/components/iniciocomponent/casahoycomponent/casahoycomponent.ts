import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { DatosLimpieza, Milimpiezadatos } from '../../limpieza/mi-limpieza.datos';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Platosdelmenuservice } from '../../../services/platosdelmenuservice';
import { MenuSemanalDTO } from '../../../models/MenuSemanalDTO';
import { PlatoDelMenuDTO } from '../../../models/PlatoDelMenuDTO';
import { diaCorto, diaLargo, diasDeSemana, lunesDe, sumarDias } from '../../cocina/cocina-util';
import { cocineraDe, proximaCocina, quienTiene } from '../../cocina/cocinera-util';
import { hoyISO } from '../../usuarioscomponent/usuarias-util';
import { deISO } from '../../limpieza/limpieza-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';
import { Videocomponent } from '../../videocomponent/videocomponent';

// «Hoy en la casa»: quién cocina y qué se come, quién saca la basura y quién compra.
// Lo ven todas, arriba en Inicio, y también la administración en su Panel.
@Component({
  selector: 'app-casahoycomponent',
  imports: [RouterLink, MatIconModule, Mascotacomponent, Videocomponent],
  templateUrl: './casahoycomponent.html',
  styleUrl: './casahoycomponent.css',
})
export class Casahoycomponent implements OnInit {
  private readonly datosS = inject(Milimpiezadatos);
  private readonly mS = inject(Menussemanalesservice);
  private readonly pmS = inject(Platosdelmenuservice);

  // La administración ve además la semana completa (las chicas ya tienen «Tu semana»)
  semana = input(false);

  readonly hoy = hoyISO();
  readonly diaCorto = diaCorto;
  readonly domingo = sumarDias(lunesDe(), 6);
  readonly hastaDomingo = `Hasta el dom ${deISO(this.domingo).getDate()}`;

  cargando = signal(true);
  datos = signal<DatosLimpieza | null>(null);
  private menus = signal<MenuSemanalDTO[]>([]);
  private platos = signal<PlatoDelMenuDTO[]>([]);

  readonly cocina = computed(() => this.cocinera(this.hoy));
  readonly basura = computed(() => this.semanal('BASURA'));
  readonly compras = computed(() => this.semanal('COMPRAS'));
  readonly plato = computed(() => this.platoDe(this.hoy));
  readonly sigue = computed(() => {
    const d = this.datos();
    const p = d ? proximaCocina(this.hoy, d.turnos, d.usuarias, d.cambios, d.yo?.id) : null;
    if (!p) return '';
    const cuando = p.fecha === sumarDias(this.hoy, 1) ? 'Mañana' : `El ${diaLargo(p.fecha).replace(',', '')}`;
    return p.quien === 'Tú' ? `${cuando} cocinas tú` : `${cuando} cocina ${p.quien}`;
  });
  readonly dias = computed(() => diasDeSemana(lunesDe()).map((fecha) => ({ fecha, plato: this.platoDe(fecha), quien: this.cocinera(fecha) })));

  ngOnInit(): void {
    forkJoin({
      d: this.datosS.cargar().pipe(catchError(() => of(null))),
      m: this.mS.list().pipe(catchError(() => of([] as MenuSemanalDTO[]))),
      p: this.pmS.list().pipe(catchError(() => of([] as PlatoDelMenuDTO[]))),
    }).subscribe(({ d, m, p }) => {
      this.datos.set(d); this.menus.set(m); this.platos.set(p);
      this.cargando.set(false);
    });
  }

  private cocinera(fecha: string): string {
    const d = this.datos();
    return d ? cocineraDe(fecha, d.turnos, d.usuarias, d.cambios, d.yo?.id) : '';
  }

  private semanal(tipo: string): string {
    const d = this.datos();
    return d ? quienTiene(tipo, this.domingo, d.turnos, d.usuarias, d.cambios, d.yo?.id) : '';
  }

  private platoDe(fecha: string): string {
    const publicados = new Set(this.menus().filter((m) => m.estado === 'PUBLICADO').map((m) => m.idMenuSemanal));
    return this.platos().find((p) => publicados.has(p.idMenu) && p.fecha === fecha)?.nombrePlato ?? '';
  }
}
