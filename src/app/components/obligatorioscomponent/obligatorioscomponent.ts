import { Component, ElementRef, HostListener, OnDestroy, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { A11yModule } from '@angular/cdk/a11y';
import { AvisoListDTO } from '../../models/AvisoListDTO';
import { PendienteCasaDTO } from '../../models/PendienteCasaDTO';
import { Avisoservice } from '../../services/avisoservice';
import { Avisolecturaservice } from '../../services/avisolecturaservice';
import { Pendientesservice } from '../../services/pendientesservice';
import { borrarMemoriaConsultas } from '../../core/interceptors/cache-interceptor';
import { cuando, tipoDe } from '../pendientescomponent/pendientes-util';

// Lo que no se puede ignorar: tapa la pantalla hasta que responda cada pendiente y marque «Entendido» en cada aviso.
// No tiene botón de cerrar; solo aparece «Seguir por ahora» si falla la conexión, para no dejarla atrapada.
@Component({
  selector: 'app-obligatorioscomponent',
  imports: [MatIconModule, A11yModule],
  templateUrl: './obligatorioscomponent.html',
  styleUrl: './obligatorioscomponent.css',
})
export class Obligatorioscomponent implements OnDestroy {
  private readonly pS = inject(Pendientesservice);
  private readonly aS = inject(Avisoservice);
  private readonly alS = inject(Avisolecturaservice);
  readonly miId = input.required<number>();

  readonly pendientes = signal<PendienteCasaDTO[]>([]);
  readonly avisos = signal<AvisoListDTO[]>([]);
  readonly guardando = signal(false);
  readonly fallo = signal(false);
  readonly pausado = signal(false);
  readonly total = computed(() => this.pendientes().length + this.avisos().length);
  readonly pendiente = computed(() => this.pendientes()[0] ?? null);
  readonly aviso = computed(() => (this.pendiente() ? null : this.avisos()[0] ?? null));
  readonly visible = computed(() => this.total() > 0 && !this.pausado());
  readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');
  readonly tipoDe = tipoDe;
  readonly cuando = cuando;
  private vistos = new Set<number>();

  constructor() {
    effect(() => { if (this.miId()) this.cargar(); });
    effect(() => {
      document.documentElement.classList.toggle('rb-obligatorio', this.visible());
      const p = this.visible() ? this.pendiente() : null;
      this.titulo()?.nativeElement.focus();
      // Queda registrada la hora en que lo vio
      if (p?.idPendiente && !this.vistos.has(p.idPendiente)) {
        this.vistos.add(p.idPendiente);
        this.pS.marcarVisto(p.idPendiente).subscribe({ error: () => {} });
      }
    });
  }

  ngOnDestroy(): void {
    document.documentElement.classList.remove('rb-obligatorio');
  }

  // Al llegar un aviso al celular, o al volver a la app, se mira otra vez
  @HostListener('window:rb-aviso')
  llego(): void {
    borrarMemoriaConsultas();
    this.pausado.set(false);
    this.cargar();
  }

  @HostListener('document:visibilitychange')
  volvio(): void {
    if (document.visibilityState === 'visible') this.llego();
  }

  cargar(): void {
    const hace7 = new Date(Date.now() - 7 * 86400000).toISOString();
    forkJoin({
      p: this.pS.listarPorResponder().pipe(catchError(() => of([] as PendienteCasaDTO[]))),
      a: this.aS.noLeidos(this.miId()).pipe(catchError(() => of([] as AvisoListDTO[]))),
    }).subscribe(({ p, a }) => {
      this.pendientes.set(p);
      this.avisos.set(a.filter((x) => x.idUsuario !== this.miId() && String(x.fechaPublicacion) >= hace7));
    });
  }

  responder(respuesta: string): void {
    const p = this.pendiente();
    if (!p?.idPendiente || this.guardando()) return;
    this.guardar(this.pS.responder(p.idPendiente, respuesta), () => this.pendientes.update((l) => l.slice(1)));
  }

  entendido(): void {
    const a = this.aviso();
    if (!a || this.guardando()) return;
    const d = new Date();
    const fecha = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    this.guardar(this.alS.insert({ idLectura: null, idAviso: a.idAviso, idUsuario: this.miId(), fechaLectura: fecha }), () => this.avisos.update((l) => l.slice(1)));
  }

  private guardar(pedido: { subscribe: (o: { next: () => void; error: (e: { status?: number }) => void }) => unknown }, listo: () => void): void {
    this.guardando.set(true);
    this.fallo.set(false);
    pedido.subscribe({
      next: () => {
        this.guardando.set(false);
        listo();
        if (!this.total()) window.dispatchEvent(new Event('rb-contar'));
      },
      error: (e) => {
        this.guardando.set(false);
        // 400: otra ya lo resolvió mientras lo leía; se vuelve a cargar la lista
        if (e.status === 400) this.cargar();
        else this.fallo.set(true);
      },
    });
  }
}
