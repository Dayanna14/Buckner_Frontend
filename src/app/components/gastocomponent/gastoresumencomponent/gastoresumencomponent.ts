import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { GastoListDTO } from '../../../models/GastoListDTO';
import { ReporteMensualListDTO } from '../../../models/ReporteMensualListDTO';
import { Gastoservice } from '../../../services/gastoservice';
import { Categoriagastoservice } from '../../../services/categoriagastoservice';
import { Reportemensualservice } from '../../../services/reportemensualservice';
import { Usersservice } from '../../../services/usersservice';
import { ReporteMensualInsertDTO } from '../../../models/ReporteMensualInsertDTO';
import { Router } from '@angular/router';
import { Ui } from '../../../services/uiservice';
import { descargarExcel, mesActual, nombreMes, rangoMes } from '../gasto-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Gastos y reportes: en qué se gastó este mes, los últimos gastos y los reportes mensuales
@Component({
  selector: 'app-gastoresumencomponent',
  imports: [Mascotacomponent, CurrencyPipe, DatePipe, RouterLink, MatIconModule],
  templateUrl: './gastoresumencomponent.html',
  styleUrl: './gastoresumencomponent.css',
})
export class Gastoresumencomponent implements OnInit {
  mes: string = mesActual();
  gastos: GastoListDTO[] = [];
  categorias = new Map<number, string>();
  porCategoria: { nombre: string; total: number; color: string }[] = [];
  total: number = 0;
  reportes: ReporteMensualListDTO[] = [];
  cargando: boolean = true;
  generando: boolean = false;
  colores = ['#d97833', '#6b52c7', '#2fb37f', '#9a96b5', '#3f9bd9', '#bf8c0d'];

  constructor(
    private gS: Gastoservice,
    private cS: Categoriagastoservice,
    private rS: Reportemensualservice,
    private ui: Ui,
    private uS: Usersservice,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const r = rangoMes(this.mes);
    forkJoin({ gastos: this.gS.listarPorRango(r.inicio, r.fin), categorias: this.cS.list(), reportes: this.rS.list() }).subscribe({
      next: ({ gastos, categorias, reportes }) => {
        this.categorias = new Map(categorias.map((c) => [c.idCategoria, c.nombre]));
        this.gastos = [...gastos].sort((a, b) => b.fecha.localeCompare(a.fecha));
        // Los anulados se ven en la lista, pero no suman (igual que el total del reporte del mes)
        const activos = gastos.filter((g) => g.estado !== 'ANULADO');
        this.total = activos.reduce((s, g) => s + Number(g.monto), 0);
        const suma = new Map<string, number>();
        activos.forEach((g) => { const n = this.categorias.get(g.idCategoria) ?? 'Otros'; suma.set(n, (suma.get(n) ?? 0) + Number(g.monto)); });
        this.porCategoria = [...suma.entries()].sort((a, b) => b[1] - a[1]).map(([nombre, total], i) => ({ nombre, total, color: this.colores[i % this.colores.length] }));
        // El reporte más nuevo de cada mes
        const ultimo = new Map<string, ReporteMensualListDTO>();
        reportes.forEach((x) => { const y = ultimo.get(x.mes); if (!y || x.version > y.version) ultimo.set(x.mes, x); });
        this.reportes = [...ultimo.values()].sort((a, b) => b.mes.localeCompare(a.mes)).slice(0, 3);
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  // RF: el reporte del mes se arma con los gastos registrados; el total lo calcula el backend
  get faltaReporteDelMes(): boolean {
    return !this.cargando && !this.reportes.some((r) => r.mes === this.mes);
  }

  generarReporte(): void {
    if (this.generando) return;
    this.generando = true;
    this.uS.yo().subscribe({
      next: (yo) => {
        const obj = new ReporteMensualInsertDTO();
        obj.mes = this.mes;
        obj.estado = 'BORRADOR';
        obj.idGeneradoPor = yo.id;
        this.rS.insert(obj).subscribe({
          next: (r) => { this.generando = false; this.ui.exito('Reporte generado'); this.router.navigate(['/gastos/reporte', r.idReporte]); },
          error: (e) => { this.generando = false; this.ui.error(e?.error?.message ?? 'No se pudo generar el reporte'); this.cdr.detectChanges(); },
        });
      },
      error: () => { this.generando = false; this.ui.error('No se encontró tu usuaria'); this.cdr.detectChanges(); },
    });
  }

  get nombreDelMes(): string {
    return nombreMes(this.mes);
  }

  nombreMes(mes: string): string {
    return nombreMes(mes);
  }

  ancho(total: number): string {
    const max = this.porCategoria[0]?.total || 1;
    return `${Math.max(4, (total / max) * 100)}%`;
  }

  aprobado(r: ReporteMensualListDTO): boolean {
    return r.estado === 'APROBADO';
  }

  descargarMes(): void {
    descargarExcel(`gastos-${this.mes}`, this.gastos, this.categorias);
  }

  // Descarga los gastos del mes de un reporte
  descargar(r: ReporteMensualListDTO): void {
    const x = rangoMes(r.mes);
    this.gS.listarPorRango(x.inicio, x.fin).subscribe({
      next: (g) => descargarExcel(`reporte-${r.mes}`, g, this.categorias),
      error: () => this.ui.error('No se pudo descargar'),
    });
  }

  get ultimoAprobado(): ReporteMensualListDTO | undefined {
    return this.reportes.find((r) => this.aprobado(r));
  }
}
