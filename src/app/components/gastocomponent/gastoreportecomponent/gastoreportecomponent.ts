import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { ReporteMensualListDTO } from '../../../models/ReporteMensualListDTO';
import { AprobacionReporteDTO } from '../../../models/AprobacionReporteDTO';
import { GastoListDTO } from '../../../models/GastoListDTO';
import { CategoriaGastoListDTO } from '../../../models/CategoriaGastoListDTO';
import { Reportemensualservice } from '../../../services/reportemensualservice';
import { Aprobacionreporteservice } from '../../../services/aprobacionreporteservice';
import { Gastoservice } from '../../../services/gastoservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Usersservice } from '../../../services/usersservice';
import { Categoriagastoservice } from '../../../services/categoriagastoservice';
import { Ui } from '../../../services/uiservice';
import { mesAnterior, nombreMes, pendienteRevision, rangoMes } from '../gasto-util';

// Revisión del reporte del mes (RF-130, RF-131 y RF-132)
// Usa signals: la pantalla se actualiza sola cuando llegan los datos del backend
@Component({
  selector: 'app-gastoreportecomponent',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './gastoreportecomponent.html',
  styleUrl: './gastoreportecomponent.css',
})
export class Gastoreportecomponent implements OnInit {
  reporte = signal<ReporteMensualListDTO | null>(null);
  anterior = signal<ReporteMensualListDTO | null>(null);
  aprobaciones = signal<AprobacionReporteDTO[]>([]);
  pendientes = signal<GastoListDTO[]>([]);
  // Para la versión impresa (PDF para Buckner): gastos válidos del mes por categoría
  gastos = signal<GastoListDTO[]>([]);
  categorias = signal<Map<number, string>>(new Map());
  porCategoria = computed(() => {
    const suma = new Map<string, number>();
    for (const g of this.gastos()) {
      const n = this.categorias().get(g.idCategoria) ?? 'Sin categoría';
      suma.set(n, (suma.get(n) ?? 0) + Number(g.monto));
    }
    return [...suma.entries()].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total);
  });
  hoyTexto = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  totalActual = signal<number | null>(null);
  observacion = signal('');
  guardando = signal(false);
  miId: number = 0;

  aprobado = computed(() => this.reporte()?.estado === 'APROBADO');

  // El total se guarda al armar el reporte: si después cambian los gastos, hay que actualizarlo
  totalDesactualizado = computed(() => {
    const r = this.reporte();
    const t = this.totalActual();
    return !this.aprobado() && t !== null && !!r && Math.abs(t - Number(r.totalGastos ?? 0)) > 0.005;
  });

  // RF-132: diferencia con el mes anterior
  variacion = computed(() => {
    const r = this.reporte();
    const a = this.anterior();
    if (!r || !a || !Number(a.totalGastos)) return null;
    return Math.round(((Number(r.totalGastos) - Number(a.totalGastos)) / Number(a.totalGastos)) * 100);
  });

  constructor(
    private route: ActivatedRoute,
    private rS: Reportemensualservice,
    private aS: Aprobacionreporteservice,
    private gS: Gastoservice,
    private cS: Comprobanteservice,
    private uS: Usersservice,
    private catS: Categoriagastoservice,
    private ui: Ui,
  ) {}

  ngOnInit(): void {
    this.uS.yo().pipe(catchError(() => of(null))).subscribe((yo) => (this.miId = yo?.id ?? 0));
    // Angular reutiliza esta pantalla al pasar de un id a otro: se recarga con cada cambio de la ruta
    this.route.paramMap.subscribe(() => { this.reporte.set(null); this.totalActual.set(null); this.listar(); });
  }

  listar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({
      r: this.rS.listId(id),
      todos: this.rS.list().pipe(catchError(() => of([] as ReporteMensualListDTO[]))),
      a: this.aS.listarPorReporte(id).pipe(catchError(() => of([] as AprobacionReporteDTO[]))),
      c: this.cS.list().pipe(catchError(() => of([]))),
      cat: this.catS.list().pipe(catchError(() => of([] as CategoriaGastoListDTO[]))),
    }).subscribe({
      next: ({ r, todos, a, c, cat }) => {
        this.categorias.set(new Map(cat.map((x) => [x.idCategoria, x.nombre])));
        const prev = mesAnterior(r.mes);
        this.anterior.set(todos.filter((x) => x.mes === prev).sort((x, y) => y.version - x.version)[0] ?? null);
        this.aprobaciones.set([...a].sort((x, y) => (y.fecha ?? '').localeCompare(x.fecha ?? '')));
        this.reporte.set(r);
        const confirmadas = new Set(c.filter((x) => x.idConfirmadoPor).map((x) => x.idComprobante));
        const rango = rangoMes(r.mes);
        this.gS.listarPorRango(rango.inicio, rango.fin).pipe(catchError(() => of([] as GastoListDTO[]))).subscribe((g) => {
          this.pendientes.set(g.filter((x) => pendienteRevision(x, confirmadas)));
          this.gastos.set(g.filter((x) => x.estado !== 'ANULADO').sort((x, y) => x.fecha.localeCompare(y.fecha)));
          this.totalActual.set(g.filter((x) => x.estado !== 'ANULADO').reduce((s, x) => s + Number(x.monto), 0));
        });
      },
      error: (e) => this.ui.error(e?.error?.message ?? 'No se encontró el reporte'),
    });
  }

  imprimir(): void {
    window.print();
  }

  actualizarTotal(): void {
    const r = this.reporte();
    if (!r) return;
    this.guardando.set(true);
    // El backend vuelve a sumar los gastos del mes que no están anulados
    this.rS.update({ ...r }).subscribe({
      next: () => { this.guardando.set(false); this.ui.exito('Total actualizado'); this.listar(); },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo actualizar'); },
    });
  }

  decidir(estado: 'APROBADO' | 'OBSERVADO'): void {
    const r = this.reporte();
    if (!r) return;
    const texto = this.observacion().trim();
    if (estado === 'OBSERVADO' && !texto) { this.ui.error('Escribe qué hay que corregir'); return; }
    const obj = new AprobacionReporteDTO();
    obj.idReporte = r.idReporte;
    obj.idAprobadoPor = this.miId;
    obj.estado = estado;
    obj.observacion = texto || null;
    this.guardando.set(true);
    this.aS.insert(obj).subscribe({
      next: () => { this.guardando.set(false); this.observacion.set(''); this.ui.exito(estado === 'APROBADO' ? 'Reporte aprobado' : 'Reporte observado: vuelve a borrador'); this.listar(); },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
    });
  }

  nombreMes(m: string): string {
    return nombreMes(m);
  }

  soles(v: number | null | undefined): string {
    return 'S/ ' + Number(v ?? 0).toFixed(2);
  }

  fecha(f: string | null): string {
    return f ? new Date(f).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' }) : '';
  }
}
