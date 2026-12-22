import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { ComprobanteInsertDTO } from '../../../models/ComprobanteInsertDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Usersservice } from '../../../services/usersservice';

// Facturas de la asistenta (igual al Figma). La tabla del CRUD sigue en /facturas/listar.
@Component({
  selector: 'app-comprobantepanelcomponent',
  imports: [DatePipe, DecimalPipe, TitleCasePipe, RouterLink, MatSnackBarModule],
  templateUrl: './comprobantepanelcomponent.html',
  styleUrl: './comprobantepanelcomponent.css',
})
export class Comprobantepanelcomponent implements OnInit {
  cargando: boolean = true;
  comprobantes: ComprobanteListDTO[] = [];
  items: ItemListaCompraListDTO[] = [];
  meses: Date[] = []; // este mes y los 2 anteriores
  mes: number = 0;
  elegido: ComprobanteListDTO | undefined;
  miId: number | null = null;

  constructor(
    private cS: Comprobanteservice,
    private iS: Itemlistacompraservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const hoy = new Date();
    this.meses = [0, 1, 2].map((n) => new Date(hoy.getFullYear(), hoy.getMonth() - n, 1));
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; } });
    this.cargar();
  }

  cargar(): void {
    forkJoin({ comprobantes: this.cS.list(), items: this.iS.list() }).subscribe({
      next: ({ comprobantes, items }) => {
        this.comprobantes = [...comprobantes].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.idComprobante - a.idComprobante);
        this.items = items;
        const id = this.elegido?.idComprobante;
        this.elegido = this.delMes.find((c) => c.idComprobante === id) ?? this.delMes[0];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar las facturas', 'error');
      },
    });
  }

  private deMes(d: Date): ComprobanteListDTO[] {
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return this.comprobantes.filter((c) => c.fecha.startsWith(clave));
  }
  get delMes(): ComprobanteListDTO[] { return this.deMes(this.meses[this.mes]); }
  get gastado(): number { return this.deMes(this.meses[0]).reduce((s, c) => s + c.total, 0); }
  get cambio(): number {
    const antes = this.deMes(this.meses[1]).reduce((s, c) => s + c.total, 0);
    return antes ? Math.round(((this.gastado - antes) * 100) / antes) : 0;
  }
  get facturasMes(): number { return this.deMes(this.meses[0]).length; }
  get vueltos(): number { return this.comprobantes.filter((c) => !c.vueltoRecibido).reduce((s, c) => s + this.vuelto(c), 0); }
  get porRevisar(): number { return this.comprobantes.filter((c) => !c.leidoPorIa).length; }

  vuelto(c: ComprobanteListDTO): number {
    return c.montoRecibido && c.montoRecibido > c.total ? c.montoRecibido - c.total : 0;
  }

  elegir(m: number): void {
    this.mes = m;
    this.elegido = this.delMes[0];
  }

  lugar(c: ComprobanteListDTO): string {
    return c.idLista ? 'Lista de compras' : 'Compra suelta';
  }

  // Lo comprado de esa lista: los 3 más caros y el resto junto
  get detalle(): { nombre: string; monto: number }[] {
    if (!this.elegido) return [];
    const lineas = this.items
      .filter((i) => i.idLista === this.elegido!.idLista && i.estado === 'COMPRADO' && i.precioUnitario)
      .map((i) => ({ nombre: `${i.nombreProducto} ${i.cantidad} ${i.unidadProducto}`, monto: i.cantidad * (i.precioUnitario ?? 0) }))
      .sort((a, b) => b.monto - a.monto);
    if (lineas.length <= 4) return lineas;
    const otros = lineas.slice(3);
    return [...lineas.slice(0, 3), { nombre: `Otros (${otros.length})`, monto: otros.reduce((s, l) => s + l.monto, 0) }];
  }

  recibiVuelto(): void {
    this.guardarConfirmacion(true);
  }

  // La boleta revisada cuenta para aprobar la rendición y el reporte del mes
  confirmar(): void {
    this.guardarConfirmacion(false);
  }

  private guardarConfirmacion(conVuelto: boolean): void {
    const c = this.elegido;
    if (!c) return;
    const dto: ComprobanteInsertDTO = {
      idComprobante: c.idComprobante,
      idLista: c.idLista,
      idUsuario: c.idUsuario,
      serie: c.serie,
      numero: c.numero,
      fecha: c.fecha,
      montoRecibido: c.montoRecibido,
      total: c.total,
      fotoUrl: c.fotoUrl,
      leidoPorIa: c.leidoPorIa,
      idConfirmadoPor: this.miId,
      vueltoRecibido: conVuelto
        ? (c.montoRecibido != null ? Math.max(0, Number(c.montoRecibido) - Number(c.total)) : null)
        : c.vueltoRecibido,
    };
    this.cS.update(dto).subscribe({
      next: () => { this.notificar(conVuelto ? 'Vuelto recibido ✦' : 'Boleta confirmada ✦', 'exito'); this.cargar(); },
      error: (err) => this.notificar(err?.error?.message ?? 'No se pudo guardar', 'error'),
    });
  }

  // Descarga las facturas del mes en un archivo que abre Excel (CSV)
  exportar(): void {
    const filas = [['Fecha', 'Lugar', 'Serie', 'Número', 'Subió', 'Total', 'Pagado', 'Vuelto', 'Vuelto recibido']];
    for (const c of this.delMes) {
      filas.push([c.fecha, this.lugar(c), c.serie, c.numero, c.apodoUsuario, c.total.toFixed(2),
        (c.montoRecibido ?? 0).toFixed(2), this.vuelto(c).toFixed(2), c.vueltoRecibido ? 'Sí' : 'No']);
    }
    const csv = '﻿' + filas.map((f) => f.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `facturas-${new DatePipe('es-PE').transform(this.meses[this.mes], 'yyyy-MM')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
