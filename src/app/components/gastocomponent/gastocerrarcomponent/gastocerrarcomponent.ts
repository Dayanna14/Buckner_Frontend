import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { InformeMesDTO } from '../../../models/InformeMesDTO';
import { Periodoeconomicoservice } from '../../../services/periodoeconomicoservice';
import { Ui } from '../../../services/uiservice';
import { mesActual, mesAnterior, mesConAnio, mesDe, nombreMes, soles } from '../gasto-util';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Cerrar el mes: su Excel, los comprobantes en un PDF y el correo, ya armados (Figma: Administración · Gastos 5)
@Component({
  selector: 'app-gastocerrarcomponent',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatIconModule],
  templateUrl: './gastocerrarcomponent.html',
  styleUrl: './gastocerrarcomponent.css',
})
export class Gastocerrarcomponent implements OnInit {
  private readonly pS = inject(Periodoeconomicoservice);
  private readonly ui = inject(Ui);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  mes = signal(mesActual());
  i = signal<InformeMesDTO | null>(null);
  cargando = signal(true);
  error = signal('');
  trabajando = signal<'' | 'excel' | 'pdf' | 'correo' | 'cierre'>('');
  avance = signal('');
  sinFotoPdf = signal<string[]>([]);
  // Los archivos del correo ya armados, listos para enviarse con un toque
  adjuntos = signal<File[]>([]);

  nombre = computed(() => nombreMes(this.mes()));
  conAnio = computed(() => mesConAnio(this.mes()));
  esActual = computed(() => this.mes() >= mesActual());
  cerrado = computed(() => this.i()?.periodo.estado === 'CERRADO');
  sinFoto = computed(() => this.i()?.filas.filter((f) => f.idComprobante && !f.fotoUrl).length ?? 0);
  porDevolver = computed(() => Number(this.i()?.periodo.porDevolver ?? 0));
  sinDinero = computed(() => !Number(this.i()?.periodo.montoRecibido ?? 0));

  ngOnInit(): void {
    const pedido = this.ruta.snapshot.queryParamMap.get('mes');
    // Los primeros días del mes lo que se cierra es el mes anterior
    this.mes.set(pedido ? mesDe(pedido) : new Date().getDate() <= 10 ? mesAnterior(mesActual()) : mesActual());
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
    this.adjuntos.set([]);
    this.sinFotoPdf.set([]);
    this.pS.informe(mes).subscribe({
      next: (i) => { if (mes === this.mes()) { this.i.set(i); this.cargando.set(false); } },
      error: (e) => {
        if (mes !== this.mes()) return;
        this.i.set(null);
        this.cargando.set(false);
        this.error.set(e?.error?.message ?? 'No se pudo cargar el mes.');
      },
    });
  }

  // ===== Archivos =====

  private async excel(i: InformeMesDTO): Promise<File> {
    const [m, { armarExcel }] = await Promise.all([import('exceljs'), import('../informe-excel')]);
    const w = new (m.default ?? m).Workbook();
    w.creator = 'RedBeca';
    armarExcel(w, i);
    return new File([(await w.xlsx.writeBuffer()) as BlobPart], `Informe-economico-${this.sufijo(i)}.xlsx`, { type: XLSX });
  }

  private async pdf(i: InformeMesDTO): Promise<File> {
    const { armarPdf } = await import('../informe-pdf');
    const r = await armarPdf(i, (k, n) => this.avance.set(`Comprobante ${k} de ${n}`));
    this.sinFotoPdf.set(r.sinFoto);
    return new File([r.archivo], `Comprobantes-${this.sufijo(i)}.pdf`, { type: 'application/pdf' });
  }

  private sufijo(i: InformeMesDTO): string {
    return mesConAnio(i.periodo.mes).toUpperCase().replace(' ', '-');
  }

  private bajar(f: File): void {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }

  async descargar(cual: 'excel' | 'pdf'): Promise<void> {
    const i = this.i();
    if (!i || this.trabajando()) return;
    this.trabajando.set(cual);
    try { this.bajar(cual === 'excel' ? await this.excel(i) : await this.pdf(i)); }
    catch (e) { console.error(e); this.ui.error('No se pudo armar el archivo. Revisa tu internet y prueba otra vez.'); }
    finally { this.trabajando.set(''); this.avance.set(''); }
  }

  // ===== Correo: se prepara, y ella lo revisa y lo envía =====

  async prepararCorreo(): Promise<void> {
    const i = this.i();
    if (!i || this.trabajando()) return;
    this.trabajando.set('correo');
    try {
      const l = [await this.excel(i), await this.pdf(i)];
      const captura = await this.captura(i);
      if (captura) l.push(captura);
      if (i.periodo.mes === this.mes()) this.adjuntos.set(l);
    } catch (e) { console.error(e); this.ui.error('No se pudo preparar el correo. Revisa tu internet y prueba otra vez.'); }
    finally { this.trabajando.set(''); this.avance.set(''); }
  }

  private async captura(i: InformeMesDTO): Promise<File | null> {
    if (!i.periodo.constanciaUrl) return null;
    const r = await fetch(i.periodo.constanciaUrl.replace(/(res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, '$1f_jpg/'));
    if (!r.ok) throw new Error('captura');
    return new File([await r.blob()], `Transferencia-${this.sufijo(i)}.jpg`, { type: 'image/jpeg' });
  }

  // En el celular y la tablet el correo se abre con los archivos ya adjuntos; en la laptop hay que adjuntarlos
  comparte = computed(() => {
    const l = this.adjuntos();
    return l.length > 0 && matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: l });
  });

  asunto = computed(() => `Informe económico HTL - ${this.conAnio()}`);
  cuerpo = computed(() => {
    const p = this.i()?.periodo;
    if (!p) return '';
    const devuelto = Number(p.montoDevuelto ?? 0);
    const captura = this.adjuntos().length > 2;
    return [`Buenas tardes:`, ``, `Les envío el informe económico de ${this.nombre()} de ${p.mes.slice(0, 4)}.`, ``,
      `Dinero que llegó: ${soles(p.montoRecibido)}`, `Gastos: ${soles(p.gastado)}`, `Comisión del banco: ${soles(p.comisionBancaria)}`,
      devuelto ? `Saldo devuelto: ${soles(devuelto)}` : `Saldo: ${soles(p.saldo)}`, ``,
      captura ? 'Adjunto el Excel, los comprobantes en un PDF (en el mismo orden) y la captura de la transferencia.' : 'Adjunto el Excel y los comprobantes en un PDF, en el mismo orden.', ``, `Saludos.`].join('\n');
  });

  async abrirCorreo(): Promise<void> {
    const l = this.adjuntos();
    if (this.comparte()) {
      try { await navigator.share({ files: l, title: this.asunto(), text: this.cuerpo() }); return; }
      catch (e: any) { if (e?.name === 'AbortError') return; }
    }
    for (const f of l) { this.bajar(f); await new Promise((r) => setTimeout(r, 400)); }
    location.href = `mailto:?subject=${encodeURIComponent(this.asunto())}&body=${encodeURIComponent(this.cuerpo().replace(/\n/g, '\r\n'))}`;
  }

  // ===== Cerrar y reabrir =====

  cerrar(): void {
    const i = this.i();
    if (!i || this.trabajando()) return;
    const pendientes = [i.avisos.length ? `${i.avisos.length} ${i.avisos.length === 1 ? 'aviso' : 'avisos'} por revisar` : '', this.porDevolver() > 0 ? `${soles(this.porDevolver())} por devolver` : ''].filter(Boolean);
    this.ui.confirmar({
      titulo: `¿Cerrar ${this.nombre()}?`,
      detalle: (pendientes.length ? `Todavía hay ${pendientes.join(' y ')}. ` : '') + 'Nadie podrá agregar ni cambiar gastos de este mes. Si hace falta, lo puedes reabrir.',
      boton: pendientes.length ? 'Cerrar igual' : 'Sí, cerrar',
    }).subscribe((si) => { if (si) this.cambiarEstado(this.pS.cerrar(i.periodo.mes, true), 'Mes cerrado'); });
  }

  reabrir(): void {
    const i = this.i();
    if (!i || this.trabajando()) return;
    this.ui.confirmar({ titulo: `¿Reabrir ${this.nombre()}?`, detalle: 'Se podrán cambiar sus gastos. Si ya enviaste el informe, tendrás que enviarlo otra vez.', boton: 'Reabrir' })
      .subscribe((si) => { if (si) this.cambiarEstado(this.pS.reabrir(i.periodo.mes), 'Mes abierto otra vez'); });
  }

  private cambiarEstado(pedido: ReturnType<Periodoeconomicoservice['reabrir']>, mensaje: string): void {
    this.trabajando.set('cierre');
    pedido.subscribe({
      next: (r) => { this.trabajando.set(''); this.adjuntos.set([]); this.i.set(r); this.ui.exito(mensaje); },
      error: (e) => { this.trabajando.set(''); this.ui.error(e?.error?.message ?? 'No se pudo guardar'); },
    });
  }
}
