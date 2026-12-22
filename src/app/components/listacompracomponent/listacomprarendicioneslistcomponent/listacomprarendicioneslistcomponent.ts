import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { RendicionCompraListDTO } from '../../../models/RendicionCompraListDTO';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Rendicioncompraservice } from '../../../services/rendicioncompraservice';

interface FilaRendicion {
  lista: ListaCompraListDTO;
  r: RendicionCompraListDTO | null;
  estado: string;
}

// Rendiciones pendientes, con diferencias e historial (RF-89, RF-90 y RF-152)
@Component({
  selector: 'app-listacomprarendicioneslistcomponent',
  imports: [RouterLink, MatIconModule],
  templateUrl: './listacomprarendicioneslistcomponent.html',
  styleUrl: './listacomprarendicioneslistcomponent.css',
})
export class Listacomprarendicioneslistcomponent implements OnInit {
  filas: FilaRendicion[] = [];
  filtro: string = 'POR_REVISAR';
  cargando: boolean = true;

  readonly filtros = [
    { valor: 'POR_REVISAR', texto: 'Por revisar' },
    { valor: 'DIFERENCIA', texto: 'Con diferencia' },
    { valor: 'SIN_RENDIR', texto: 'Sin rendir' },
    { valor: 'APROBADA', texto: 'Historial' },
  ];

  constructor(private lS: Listacompraservice, private rS: Rendicioncompraservice, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    forkJoin({
      l: this.lS.list().pipe(catchError(() => of([] as ListaCompraListDTO[]))),
      r: this.rS.list().pipe(catchError(() => of([] as RendicionCompraListDTO[]))),
    }).subscribe(({ l, r }) => {
      this.filas = l
        .map((lista) => {
          const x = r.find((y) => y.idLista === lista.idLista) ?? null;
          return { lista, r: x, estado: x ? x.estado : 'SIN_RENDIR' };
        })
        .sort((a, b) => b.lista.fecha.localeCompare(a.lista.fecha));
      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  // Diferencia: lo que debía volver y no volvió, o se gastó más de lo recibido
  diferencia(f: FilaRendicion): number {
    if (!f.r) return 0;
    return Math.round((Number(f.r.saldoCalculado) - Number(f.r.montoDevuelto ?? 0)) * 100) / 100;
  }

  cuenta(v: string): number {
    return this.visibles(v).length;
  }

  visibles(v: string = this.filtro): FilaRendicion[] {
    switch (v) {
      case 'POR_REVISAR': return this.filas.filter((f) => f.estado === 'PENDIENTE' || f.estado === 'OBSERVADA');
      case 'DIFERENCIA': return this.filas.filter((f) => f.r && f.estado !== 'APROBADA' && this.diferencia(f) !== 0);
      case 'SIN_RENDIR': return this.filas.filter((f) => !f.r && !!f.lista.cerrada);
      default: return this.filas.filter((f) => f.estado === 'APROBADA');
    }
  }

  fechaC(f: string): string {
    return f ? new Date(f + 'T00:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : '';
  }

  soles(v: number | null): string {
    return 'S/ ' + Number(v ?? 0).toFixed(2);
  }

  textoEstado(e: string): string {
    return e === 'APROBADA' ? 'Aprobada' : e === 'OBSERVADA' ? 'Observada' : e === 'PENDIENTE' ? 'Por revisar' : 'Sin rendir';
  }
}
