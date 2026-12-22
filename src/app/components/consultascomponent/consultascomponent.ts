import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { ContarDTO } from '../../models/ContarDTO';
import { MontoDTO } from '../../models/MontoDTO';
import { DistribucionDTO } from '../../models/DistribucionDTO';
import { CantidadProductoDTO } from '../../models/CantidadProductoDTO';
import { MovimientoResidenteDTO } from '../../models/MovimientoResidenteDTO';
import { EntregaAtrasadaDTO } from '../../models/EntregaAtrasadaDTO';
import { Reporteservice } from '../../services/reporteservice';
import { Menucomponent } from '../menucomponent/menucomponent';

interface FilaDistribucion {
  apodo: string;
  por: Record<string, number>;
  total: number;
}

// Consultas de apoyo a la decisión (RF-132, RF-142, RF-145 a RF-147, RF-149 y RF-151)
@Component({
  selector: 'app-consultascomponent',
  imports: [FormsModule, RouterLink, MatIconModule, Menucomponent],
  templateUrl: './consultascomponent.html',
  styleUrl: './consultascomponent.css',
})
export class Consultascomponent implements OnInit {
  inicio: string = '';
  fin: string = '';
  atrasadas: EntregaAtrasadaDTO[] = [];
  rechazos: ContarDTO[] = [];
  distribucion: FilaDistribucion[] = [];
  actividades: string[] = [];
  consumo: CantidadProductoDTO[] = [];
  meses: MontoDTO[] = [];
  movimientos: MovimientoResidenteDTO[] = [];
  cargando: boolean = true;

  readonly periodos = [
    { meses: 1, texto: 'Este mes' },
    { meses: 3, texto: '3 meses' },
    { meses: 6, texto: '6 meses' },
    { meses: 12, texto: 'Un año' },
  ];
  periodo: number = 3;

  constructor(private rS: Reporteservice, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.rS.entregasAtrasadas().pipe(catchError(() => of([] as EntregaAtrasadaDTO[]))).subscribe((a) => { this.atrasadas = a; this.cdr.detectChanges(); });
    this.rS.rechazosPorArea().pipe(catchError(() => of([] as ContarDTO[]))).subscribe((r) => { this.rechazos = [...r].sort((a, b) => b.quantity - a.quantity); this.cdr.detectChanges(); });
    this.elegir(3);
  }

  elegir(meses: number): void {
    this.periodo = meses;
    const hoy = new Date();
    const ini = new Date(hoy.getFullYear(), hoy.getMonth() - (meses - 1), 1);
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.inicio = iso(ini);
    this.fin = iso(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0));
    this.consultar();
  }

  consultar(): void {
    if (!this.inicio || !this.fin) return;
    this.cargando = true;
    forkJoin({
      d: this.rS.distribucion(this.inicio, this.fin).pipe(catchError(() => of([] as DistribucionDTO[]))),
      c: this.rS.mayorConsumo(this.inicio, this.fin).pipe(catchError(() => of([] as CantidadProductoDTO[]))),
      m: this.rS.gastosPorMes(this.inicio, this.fin).pipe(catchError(() => of([] as MontoDTO[]))),
      i: this.rS.ingresosEgresos(this.inicio, this.fin).pipe(catchError(() => of([] as MovimientoResidenteDTO[]))),
    }).subscribe(({ d, c, m, i }) => {
      this.armarDistribucion(d);
      this.consumo = [...c].sort((a, b) => Number(b.cantidad) - Number(a.cantidad)).slice(0, 10);
      this.meses = [...m].sort((a, b) => a.nombre.localeCompare(b.nombre));
      this.movimientos = [...i].sort((a, b) => b.fecha.localeCompare(a.fecha));
      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  // Una fila por chica y una columna por actividad
  private armarDistribucion(d: DistribucionDTO[]): void {
    this.actividades = [...new Set(d.map((x) => x.actividad))].sort();
    const m = new Map<string, FilaDistribucion>();
    d.forEach((x) => {
      const f = m.get(x.apodo) ?? { apodo: x.apodo, por: {}, total: 0 };
      f.por[x.actividad] = (f.por[x.actividad] ?? 0) + Number(x.cantidad);
      f.total += Number(x.cantidad);
      m.set(x.apodo, f);
    });
    this.distribucion = [...m.values()].sort((a, b) => b.total - a.total);
  }

  get promedio(): number {
    return this.distribucion.length ? this.distribucion.reduce((s, f) => s + f.total, 0) / this.distribucion.length : 0;
  }

  get maxRechazos(): number {
    return Math.max(1, ...this.rechazos.map((r) => r.quantity));
  }

  get maxMes(): number {
    return Math.max(1, ...this.meses.map((r) => Number(r.monto)));
  }

  get maxConsumo(): number {
    return Math.max(1, ...this.consumo.map((r) => Number(r.cantidad)));
  }

  ancho(v: number, max: number): string {
    return Math.max(4, Math.round((Number(v) / max) * 100)) + '%';
  }

  // Diferencia con el mes anterior de la lista
  variacion(i: number): number | null {
    if (i === 0) return null;
    const a = Number(this.meses[i - 1].monto);
    return a ? Math.round(((Number(this.meses[i].monto) - a) / a) * 100) : null;
  }

  nombreMes(m: string): string {
    const [y, mm] = m.split('-').map(Number);
    if (!y || !mm) return m;
    const t = new Date(y, mm - 1, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  fecha(f: string): string {
    return f ? new Date(f.length === 10 ? f + 'T00:00:00' : f).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : '';
  }

  soles(v: number): string {
    return 'S/ ' + Number(v).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  num(v: number): string {
    return Number(v).toLocaleString('es-PE', { maximumFractionDigits: 1 });
  }
}
