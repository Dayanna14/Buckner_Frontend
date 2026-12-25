import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PeriodoEconomicoDTO } from '../../../models/PeriodoEconomicoDTO';
import { Periodoeconomicoservice } from '../../../services/periodoeconomicoservice';
import { Ui } from '../../../services/uiservice';
import { Subirfotocomponent } from '../../subirfotocomponent/subirfotocomponent';
import { mesActual, mesAnterior, nombreMes, rangoMes } from '../gasto-util';

// Dinero y saldo: lo que llegó, lo gastado, la comisión del banco y la devolución de lo que queda
@Component({
  selector: 'app-gastodinerocomponent',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, MatIconModule, Subirfotocomponent],
  templateUrl: './gastodinerocomponent.html',
  styleUrl: './gastodinerocomponent.css',
})
export class Gastodinerocomponent implements OnInit {
  private readonly pS = inject(Periodoeconomicoservice);
  private readonly ui = inject(Ui);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  mes = signal(mesActual());
  p = signal<PeriodoEconomicoDTO | null>(null);
  cargando = signal(true);
  guardando = signal(false);
  editando = signal(false);
  error = signal('');

  // Lo que se escribe; se copia de lo guardado cada vez que carga
  recibido: number | null = null;
  fechaRecepcion = '';
  comision: number | null = null;
  devuelto: number | null = null;
  fechaDevolucion = '';
  constancia = '';

  titulo = computed(() => { const n = nombreMes(this.mes()); return n[0].toUpperCase() + n.slice(1) + ' ' + this.mes().slice(0, 4); });
  esMesActual = computed(() => this.mes() >= mesActual());
  cerrado = computed(() => this.p()?.estado === 'CERRADO');
  sinDinero = computed(() => !Number(this.p()?.montoRecibido ?? 0));
  devolvioTodo = computed(() => !!this.p()?.montoDevuelto && !Number(this.p()?.porDevolver));

  ngOnInit(): void {
    const m = this.ruta.snapshot.queryParamMap.get('mes') ?? '';
    if (/^20\d{2}-(0[1-9]|1[0-2])$/.test(m) && m <= mesActual()) this.mes.set(m);
    this.cargar();
  }

  cambiarMes(n: number): void {
    this.mes.set(mesAnterior(this.mes(), n));
    this.router.navigate([], { relativeTo: this.ruta, queryParams: { mes: this.mes() }, replaceUrl: true });
    this.cargar();
  }

  cargar(): void {
    const mes = this.mes();
    this.cargando.set(true);
    this.error.set('');
    this.pS.buscarMes(mes).subscribe({
      // Si cambió de mes mientras cargaba, esta respuesta ya no sirve
      next: (p) => { if (mes === this.mes()) this.mostrar(p); },
      error: (e) => {
        if (mes !== this.mes()) return;
        this.p.set(null);
        this.cargando.set(false);
        this.error.set(e?.error?.message ?? 'No se pudo cargar el dinero del mes.');
      },
    });
  }

  private mostrar(p: PeriodoEconomicoDTO): void {
    this.p.set(p);
    this.recibido = Number(p.montoRecibido) || null;
    this.fechaRecepcion = p.fechaRecepcion ?? '';
    this.comision = Number(p.comisionBancaria) || null;
    this.devuelto = p.montoDevuelto ?? (Number(p.porDevolver) || null);
    this.fechaDevolucion = p.fechaDevolucion ?? '';
    this.constancia = p.constanciaUrl ?? '';
    this.editando.set(false);
    this.cargando.set(false);
  }

  guardarDinero(): void {
    const p = this.p();
    if (!p) return;
    if (!(Number(this.recibido) > 0)) { this.ui.error('Escribe cuánto dinero llegó'); return; }
    if (Number(this.comision) < 0) { this.ui.error('La comisión no puede ser negativa'); return; }
    this.guardar({ ...p, montoRecibido: Number(this.recibido), fechaRecepcion: this.fechaRecepcion || null, comisionBancaria: Number(this.comision ?? 0) }, 'Dinero del mes guardado');
  }

  guardarDevolucion(): void {
    const p = this.p();
    if (!p) return;
    if (!(Number(this.devuelto) > 0)) { this.ui.error('Escribe cuánto se devolvió'); return; }
    if (!this.fechaDevolucion) { this.ui.error('Escribe la fecha de la devolución'); return; }
    this.guardar({ ...p, montoDevuelto: Number(this.devuelto), fechaDevolucion: this.fechaDevolucion, constanciaUrl: this.constancia || null }, 'Devolución guardada');
  }

  quitarDevolucion(): void {
    const p = this.p();
    if (!p) return;
    this.ui.confirmar({ titulo: '¿Quitar la devolución anotada?', detalle: 'El saldo volverá a quedar pendiente. No mueve dinero.', boton: 'Quitar' })
      .subscribe((si) => { if (si) this.guardar({ ...p, montoDevuelto: null, fechaDevolucion: null, constanciaUrl: null }, 'Devolución quitada'); });
  }

  private guardar(obj: PeriodoEconomicoDTO, mensaje: string): void {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.pS.guardar(obj).subscribe({
      next: (p) => { this.guardando.set(false); this.mostrar(p); this.ui.exito(mensaje); },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
    });
  }

  finDeMes(): string {
    return rangoMes(this.mes()).fin;
  }
}
