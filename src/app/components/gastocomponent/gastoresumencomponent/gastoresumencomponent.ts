import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { AvisoGastoDTO, FilaInformeDTO, InformeMesDTO } from '../../../models/InformeMesDTO';
import { ReporteMensualListDTO } from '../../../models/ReporteMensualListDTO';
import { Periodoeconomicoservice } from '../../../services/periodoeconomicoservice';
import { Reportemensualservice } from '../../../services/reportemensualservice';
import { Ui } from '../../../services/uiservice';
import { mesActual, mesAnterior, mesConAnio, mesDe, nombreMes } from '../gasto-util';

const COLORES = ['#d97833', '#6b52c7', '#d9534a', '#6b52c7', '#bf8c0d', '#2fb37f', '#2fb37f', '#9a96b5'];

// Gastos del mes: cuánto llegó, en qué se gastó y lo único que hay que revisar (Figma: Administración · Gastos 1)
@Component({
  selector: 'app-gastoresumencomponent',
  imports: [CurrencyPipe, RouterLink, MatIconModule],
  templateUrl: './gastoresumencomponent.html',
  styleUrl: './gastoresumencomponent.css',
})
export class Gastoresumencomponent implements OnInit {
  private readonly pS = inject(Periodoeconomicoservice);
  private readonly rS = inject(Reportemensualservice);
  private readonly ui = inject(Ui);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  mes = signal(mesActual());
  i = signal<InformeMesDTO | null>(null);
  reportes = signal<ReporteMensualListDTO[]>([]); // los que se aprobaron antes de que existiera «Cerrar el mes»
  cargando = signal(true);
  error = signal('');
  ocupado = signal(false);

  nombre = computed(() => nombreMes(this.mes()));
  conAnio = computed(() => mesConAnio(this.mes()));
  esActual = computed(() => this.mes() >= mesActual());
  cerrado = computed(() => this.i()?.periodo.estado === 'CERRADO');
  mayor = computed(() => Math.max(1, ...(this.i()?.periodo.grupos ?? []).map((g) => Number(g.total))));
  ultimos = computed(() => [...(this.i()?.filas ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.idGasto - a.idGasto).slice(0, 5));

  ngOnInit(): void {
    this.mes.set(mesDe(this.ruta.snapshot.queryParamMap.get('mes')));
    this.cargar();
    this.rS.list().pipe(catchError(() => of([] as ReporteMensualListDTO[]))).subscribe((l) => {
      const ultimo = new Map<string, ReporteMensualListDTO>();
      l.forEach((x) => { const y = ultimo.get(x.mes); if (!y || x.version > y.version) ultimo.set(x.mes, x); });
      this.reportes.set([...ultimo.values()].sort((a, b) => b.mes.localeCompare(a.mes)));
    });
  }

  reporteDelMes = computed(() => this.reportes().find((r) => r.mes === this.mes()));

  cambiarMes(n: number): void {
    this.mes.set(mesAnterior(this.mes(), n));
    this.router.navigate([], { relativeTo: this.ruta, queryParams: { mes: this.mes() }, replaceUrl: true });
    this.cargar();
  }

  cargar(): void {
    const mes = this.mes();
    this.cargando.set(true);
    this.error.set('');
    this.pS.informe(mes).subscribe({
      next: (i) => { if (mes === this.mes()) { this.i.set(i); this.cargando.set(false); } },
      error: (e) => {
        if (mes !== this.mes()) return;
        this.i.set(null);
        this.cargando.set(false);
        this.error.set(e?.error?.message ?? 'No se pudieron cargar los gastos del mes.');
      },
    });
  }

  ancho(total: number): string {
    return `${Number(total) ? Math.max(3, (Number(total) / this.mayor()) * 100) : 0}%`;
  }

  color(k: number): string {
    return COLORES[k % COLORES.length];
  }

  grupo(f: FilaInformeDTO): string {
    return this.i()?.periodo.grupos.find((g) => g.idCategoria === f.idCategoria)?.nombre ?? '';
  }

  icono(a: AvisoGastoDTO): string {
    return { RECIBO_FALTA: 'search', OTRO_NOMBRE: 'person', FOTO_PEDIDA: 'photo_camera', SIN_COMPROBANTE: 'receipt_long' }[a.tipo];
  }

  subtitulo(i: InformeMesDTO): string {
    if (this.cerrado()) return 'Mes cerrado.';
    const n = i.avisos.length;
    return n ? `Hay ${n} ${n === 1 ? 'cosa' : 'cosas'} por revisar.` : i.filas.length ? 'Todo está en orden.' : 'Todavía no hay gastos.';
  }

  // El papel se malogró: el número deja de salir como faltante
  reciboAnulado(a: AvisoGastoDTO): void {
    if (!a.numero || this.ocupado()) return;
    const n = String(a.numero).padStart(6, '0');
    this.ui.confirmar({ titulo: `¿El recibo ${n} se anuló?`, detalle: 'Márcalo solo si el papel se malogró o no se usó. Ya no saldrá como faltante.', boton: 'Sí, se anuló' }).subscribe((si) => {
      if (!si) return;
      this.ocupado.set(true);
      this.pS.anularRecibo(a.numero!).subscribe({
        next: () => { this.ocupado.set(false); this.ui.exito('Recibo ' + n + ' anulado'); this.cargar(); },
        error: (e) => { this.ocupado.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
      });
    });
  }
}
