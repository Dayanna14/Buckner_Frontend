import { DatePipe, CurrencyPipe } from '@angular/common';
import { RUC_BUCKNER } from '../../comprobantecomponent/lectura-util';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, of, switchMap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { GastoListDTO } from '../../../models/GastoListDTO';
import { GastoInsertDTO } from '../../../models/GastoInsertDTO';
import { HistorialGastoDTO } from '../../../models/HistorialGastoDTO';
import { CategoriaGastoListDTO } from '../../../models/CategoriaGastoListDTO';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { Gastoservice } from '../../../services/gastoservice';
import { Historialgastoservice } from '../../../services/historialgastoservice';
import { Categoriagastoservice } from '../../../services/categoriagastoservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Usersservice } from '../../../services/usersservice';
import { Ui } from '../../../services/uiservice';

// Un gasto: corregir con trazabilidad (RF-123), autorizar la justificación y anular (RF-124)
// Usa signals: la pantalla se actualiza sola cuando llegan los datos del backend
@Component({
  selector: 'app-gastodetallecomponent',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, MatIconModule],
  templateUrl: './gastodetallecomponent.html',
  styleUrl: './gastodetallecomponent.css',
})
export class Gastodetallecomponent implements OnInit {
  gasto = signal<GastoListDTO | null>(null);
  form = signal<GastoInsertDTO>(new GastoInsertDTO());
  motivo = signal('');
  historial = signal<HistorialGastoDTO[]>([]);
  categorias = signal<CategoriaGastoListDTO[]>([]);
  comprobante = signal<ComprobanteListDTO | null>(null);
  guardando = signal(false);
  miId: number = 0;

  corrigiendo = signal(false);

  anulado = computed(() => this.gasto()?.estado === 'ANULADO');
  categoria = computed(() => this.categorias().find((c) => c.idCategoria === this.gasto()?.idCategoria) ?? null);
  tienda = computed(() => { const c = this.comprobante(); return c?.razonSocial || c?.emisorNombre || ''; });
  otroNombre = computed(() => { const c = this.comprobante(); return c?.tipo === 'F' && c.rucCliente !== RUC_BUCKNER && !c.nombreRevisado; });
  aNombre = computed(() => { const c = this.comprobante(); return c?.tipo === 'F' && c.rucCliente === RUC_BUCKNER; });
  mes = computed(() => this.gasto()?.fecha?.slice(0, 7) ?? null);

  constructor(
    private route: ActivatedRoute,
    private gS: Gastoservice,
    private hS: Historialgastoservice,
    private cgS: Categoriagastoservice,
    private cS: Comprobanteservice,
    private uS: Usersservice,
    private ui: Ui,
  ) {}

  ngOnInit(): void {
    this.uS.yo().pipe(catchError(() => of(null))).subscribe((yo) => (this.miId = yo?.id ?? 0));
    this.cgS.list().pipe(catchError(() => of([]))).subscribe((c) => this.categorias.set(c));
    // Angular reutiliza esta pantalla al pasar de un id a otro: se recarga con cada cambio de la ruta
    this.route.paramMap.subscribe(() => { this.gasto.set(null); this.historial.set([]); this.comprobante.set(null); this.listar(); });
  }

  listar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.gS.listId(id).subscribe({
      next: (g) => {
        this.motivo.set('');
        this.corrigiendo.set(false);
        this.form.set({ ...g });
        this.gasto.set(g);
        if (g.idComprobante) this.cS.listId(g.idComprobante).pipe(catchError(() => of(null))).subscribe((c) => this.comprobante.set(c));
        this.hS.listarPorGasto(id).pipe(catchError(() => of([] as HistorialGastoDTO[]))).subscribe((h) => {
          this.historial.set([...h].sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')));
        });
      },
      error: (e) => this.ui.error(e?.error?.message ?? 'No se encontró el gasto'),
    });
  }

  nombreCategoria(id: number): string {
    return this.categorias().find((c) => c.idCategoria === id)?.nombre ?? '—';
  }

  // Lo que cambió, para dejarlo escrito en el historial
  private cambios(): string[] {
    const g = this.gasto()!;
    const f = this.form();
    const c: string[] = [];
    if (g.concepto !== f.concepto) c.push(`concepto «${g.concepto}» → «${f.concepto}»`);
    if (Number(g.monto) !== Number(f.monto)) c.push(`monto S/ ${g.monto} → S/ ${f.monto}`);
    if (g.fecha !== f.fecha) c.push(`fecha ${g.fecha} → ${f.fecha}`);
    if (g.idCategoria !== f.idCategoria) c.push(`categoría ${this.nombreCategoria(g.idCategoria)} → ${this.nombreCategoria(f.idCategoria)}`);
    if ((g.justificacion ?? '') !== (f.justificacion ?? '')) c.push('justificación');
    return c;
  }

  corregir(): void {
    const g = this.gasto();
    if (!g) return;
    const c = this.cambios();
    if (!c.length) { this.ui.error('No cambiaste nada'); return; }
    if (!this.motivo().trim()) { this.ui.error('Escribe por qué se corrige'); return; }
    const f = this.form();
    const obj: GastoInsertDTO = { ...f, estado: 'CORREGIDO', idJustificacionAutorizadaPor: f.justificacion === g.justificacion ? g.idJustificacionAutorizadaPor : null };
    this.guardar(obj, `${this.motivo().trim()}. Cambió: ${c.join('; ')}.`, 'CORRECCION', 'Gasto corregido');
  }

  autorizar(): void {
    const g = this.gasto();
    if (!g?.justificacion) { this.ui.error('Primero escribe la justificación y guarda la corrección'); return; }
    const obj: GastoInsertDTO = { ...g, idJustificacionAutorizadaPor: this.miId };
    this.guardar(obj, `Autorizó el gasto sin comprobante: ${g.justificacion}`, 'AUTORIZACION', 'Justificación autorizada');
  }

  private guardar(obj: GastoInsertDTO, detalle: string, accion: string, ok: string): void {
    this.guardando.set(true);
    this.gS.update(obj).pipe(
      switchMap((g) => {
        const h = new HistorialGastoDTO();
        h.idGasto = g.idGasto;
        h.accion = accion;
        h.detalle = detalle.slice(0, 250);
        h.idUsuario = this.miId;
        return this.hS.insert(h);
      }),
    ).subscribe({
      next: () => { this.guardando.set(false); this.ui.exito(ok); this.listar(); },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
    });
  }

  anular(): void {
    const g = this.gasto();
    if (!g) return;
    this.ui.confirmar({
      titulo: '¿Anular este gasto?',
      detalle: 'No se borra: queda en el historial como anulado y deja de sumar en el reporte del mes.',
      boton: 'Sí, anular',
    }).subscribe((si) => {
      // Se anula el gasto que se confirmó, aunque la pantalla haya cambiado de gasto
      if (!si) return;
      this.guardando.set(true);
      this.gS.delete(g.idGasto).subscribe({
        next: () => { this.guardando.set(false); this.ui.exito('Gasto anulado'); this.listar(); },
        error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo anular'); },
      });
    });
  }

  tipoDoc(c: ComprobanteListDTO): string {
    return { F: 'Factura', B: 'Boleta', R: 'Recibo de Buckner', O: 'Operación', RHE: 'Recibo por honorarios' }[c.tipo ?? ''] ?? 'Comprobante';
  }

  numeroDoc(c: ComprobanteListDTO): string {
    return !c.serie || ['R', 'O', 'RHE'].includes(c.serie) ? c.numero : `${c.serie}-${c.numero}`;
  }

  pedirFoto(): void {
    const c = this.comprobante();
    if (c) this.marcar(this.cS.pedirFoto(c.idComprobante), `Le avisamos a ${c.apodoUsuario}`);
  }

  dejarla(): void {
    const c = this.comprobante();
    if (c) this.marcar(this.cS.nombreRevisado(c.idComprobante), 'Listo, se queda así');
  }

  private marcar(pedido: Observable<void>, ok: string): void {
    this.guardando.set(true);
    pedido.subscribe({
      next: () => { this.guardando.set(false); this.ui.exito(ok); this.listar(); },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
    });
  }

  cancelar(): void {
    this.form.set({ ...this.gasto()! });
    this.motivo.set('');
    this.corrigiendo.set(false);
  }

  fecha(f: string | null): string {
    return f ? new Date(f).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  }

  textoAccion(a: string): string {
    return a === 'ANULACION' ? 'Anuló' : a === 'AUTORIZACION' ? 'Autorizó' : a === 'CORRECCION' ? 'Corrigió' : a.charAt(0) + a.slice(1).toLowerCase();
  }
}
