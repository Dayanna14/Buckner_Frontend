import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CategoriaGastoListDTO } from '../../../models/CategoriaGastoListDTO';
import { GastoListDTO } from '../../../models/GastoListDTO';
import { Gastoservice } from '../../../services/gastoservice';
import { Categoriagastoservice } from '../../../services/categoriagastoservice';
import { descargarExcel, mesActual, mesAnterior, nombreMes, pendienteRevision, rangoMes } from '../gasto-util';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Todos los gastos: por mes y por categoría
@Component({
  selector: 'app-gastolistcomponent',
  imports: [Mascotacomponent, CurrencyPipe, DatePipe, RouterLink, MatIconModule],
  templateUrl: './gastolistcomponent.html',
  styleUrl: './gastolistcomponent.css',
})
export class Gastolistcomponent implements OnInit {
  meses: string[] = [mesActual(), mesAnterior(mesActual()), mesAnterior(mesActual(), 2)];
  mes: string = mesActual();
  categoria: number | null = null;
  gastos: GastoListDTO[] = [];
  categorias: CategoriaGastoListDTO[] = [];
  nombres = new Map<number, string>();
  responsable: number | null = null;
  soloPendientes: boolean = false;
  confirmadas = new Set<number>();
  cargando: boolean = true;

  constructor(private gS: Gastoservice, private cS: Categoriagastoservice, private coS: Comprobanteservice, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.cS.list().subscribe({ next: (l) => { this.categorias = l; this.nombres = new Map(l.map((c) => [c.idCategoria, c.nombre])); this.cdr.detectChanges(); } });
    this.coS.list().subscribe({ next: (c) => { this.confirmadas = new Set(c.filter((x) => x.idConfirmadoPor).map((x) => x.idComprobante)); this.cdr.detectChanges(); } });
    this.listar();
  }

  listar(): void {
    this.cargando = true;
    const r = rangoMes(this.mes);
    this.gS.listarPorRango(r.inicio, r.fin).subscribe({
      next: (l) => { this.gastos = [...l].sort((a, b) => b.fecha.localeCompare(a.fecha)); this.cargando = false; this.cdr.detectChanges(); },
      error: () => { this.gastos = []; this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  elegirMes(m: string): void {
    this.mes = m;
    this.listar();
  }

  // RF-126: por categoría y por responsable; RF-130: solo los pendientes de revisión
  get filtrados(): GastoListDTO[] {
    return this.gastos.filter((g) =>
      (this.categoria === null || g.idCategoria === this.categoria) &&
      (this.responsable === null || g.idRegistradoPor === this.responsable) &&
      (!this.soloPendientes || this.pendiente(g)));
  }

  get responsables(): { id: number; apodo: string }[] {
    const m = new Map<number, string>();
    this.gastos.forEach((g) => m.set(g.idRegistradoPor, g.apodoRegistradoPor));
    return [...m].map(([id, apodo]) => ({ id, apodo }));
  }

  pendiente(g: GastoListDTO): boolean {
    return pendienteRevision(g, this.confirmadas);
  }

  get porRevisar(): number {
    return this.gastos.filter((g) => this.pendiente(g)).length;
  }

  // Los anulados no suman
  // Los anulados no suman al total ni cuentan como gastos
  get activos(): number {
    return this.filtrados.filter((g) => g.estado !== 'ANULADO').length;
  }

  get total(): number {
    return this.filtrados.filter((g) => g.estado !== 'ANULADO').reduce((s, g) => s + Number(g.monto), 0);
  }

  nombreMes(m: string): string {
    return nombreMes(m);
  }

  descargar(): void {
    descargarExcel(`gastos-${this.mes}`, this.filtrados, this.nombres);
  }
}
