import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ZonaListDTO } from '../../../models/ZonaListDTO';
import { ItemRevisionZonaListDTO } from '../../../models/ItemRevisionZonaListDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { EntregaLimpiezaListDTO } from '../../../models/EntregaLimpiezaListDTO';
import { Zonaservice } from '../../../services/zonaservice';
import { Itemrevisionzonaservice } from '../../../services/itemrevisionzonaservice';
import { Turnoservice } from '../../../services/turnoservice';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';

// Una zona con sus puntos, quién la tiene esta semana y cómo le va
interface TarjetaZona {
  zona: ZonaListDTO;
  puntos: ItemRevisionZonaListDTO[];
  turno: TurnoListDTO | undefined;
  estado: string;
  chip: string;
  alaPrimera: number; // % de semanas aceptada en el primer intento
}

// Zonas de la asistenta (igual al Figma). La tabla del CRUD sigue en /zonas/listar.
@Component({
  selector: 'app-zonapanelcomponent',
  imports: [RouterLink],
  templateUrl: './zonapanelcomponent.html',
  styleUrl: './zonapanelcomponent.css',
})
export class Zonapanelcomponent implements OnInit {
  cargando: boolean = true;
  tarjetas: TarjetaZona[] = [];

  constructor(
    private zS: Zonaservice,
    private iS: Itemrevisionzonaservice,
    private tS: Turnoservice,
    private eS: Entregalimpiezaservice,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const hoy = this.iso(new Date());
    forkJoin({ zonas: this.zS.list(), items: this.iS.list(), turnos: this.tS.list(), entregas: this.eS.list() }).subscribe({
      next: ({ zonas, items, turnos, entregas }) => {
        this.tarjetas = zonas
          .filter((z) => z.activa)
          .sort((a, b) => a.orden - b.orden)
          .map((z) => {
            const turnosZona = turnos.filter((t) => t.tipo === 'ZONA' && t.zonaIdZona === z.idZona);
            const turno = turnosZona.find((t) => t.fechaInicio <= hoy && t.fechaFin >= hoy);
            const ultima = turno
              ? entregas.filter((e) => e.turnoIdTurno === turno.idTurno).sort((a, b) => b.intento - a.intento)[0]
              : undefined;
            const e = ultima?.estado;
            const estado = !e ? 'Sin entregar' : e === 'PENDIENTE' ? 'Por revisar' : e === 'RECHAZADA' ? 'Rechazada' : 'Aceptada';
            const chip = !e ? 'info' : e === 'PENDIENTE' ? 'aviso' : e === 'RECHAZADA' ? 'mal' : 'ok';
            // De las semanas que ya tienen revisión, cuántas salieron bien al primer intento
            const primeras = turnosZona
              .map((t) => entregas.find((x) => x.turnoIdTurno === t.idTurno && x.intento === 1 && x.estado !== 'PENDIENTE'))
              .filter((x) => !!x);
            const bien = primeras.filter((x) => x!.estado !== 'RECHAZADA').length;
            const alaPrimera = primeras.length ? Math.round((bien * 100) / primeras.length) : 0;
            return {
              zona: z,
              puntos: items.filter((i) => i.zonaIdZona === z.idZona).sort((a, b) => a.orden - b.orden),
              turno, estado, chip, alaPrimera,
            };
          });
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  // Emoji según el nombre de la zona (como en el Figma)
  emoji(nombre: string): string {
    const n = nombre.toLowerCase();
    if (n.includes('baño')) return '🚿';
    if (n.includes('cocina')) return '🍳';
    if (n.includes('patio') || n.includes('jard')) return '🌿';
    if (n.includes('sala')) return '🛋️';
    if (n.includes('lavander')) return '🧺';
    if (n.includes('cuarto') || n.includes('dormi')) return '🛏️';
    return '🧽';
  }

  private iso(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
