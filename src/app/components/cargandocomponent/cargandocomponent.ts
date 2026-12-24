import { Component, DestroyRef, OnDestroy, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { Ui } from '../../services/uiservice';
import { AccionMascota, Mascotacomponent } from '../mascotacomponent/mascotacomponent';

interface Caja { top: number; left: number; width: number; height: number; ancho: boolean; }

// Carga de la app, en dos partes:
// 1) Al entrar a una pantalla, mientras llegan sus datos, se ve un esqueleto animado en el lugar
//    del contenido (así no aparece «no hay nada» por un instante ni salta todo después).
//    Si los datos ya estaban guardados, no se ve nada: la pantalla sale al toque.
// 2) Si una espera pasa de 1,5 s, sale la mascota «Cargando…»; si pasa de 6 s avisa que
//    está demorando; solo dice «despertando» si el servidor lleva 15 min sin contestar.
@Component({
  selector: 'app-cargandocomponent',
  imports: [Mascotacomponent],
  templateUrl: './cargandocomponent.html',
  styleUrl: './cargandocomponent.css',
})
export class Cargandocomponent implements OnDestroy {
  visible = signal(false);
  lento = signal(false);
  // Render duerme el servidor a los 15 min sin uso: solo entonces se dice que está despertando
  dormido = signal(false);
  accion = signal<AccionMascota>('barrer');
  caja = signal<Caja | null>(null);
  readonly tarjetas = [1, 2, 3];

  private readonly acciones: AccionMascota[] = ['barrer', 'cocinar', 'compras', 'basura'];
  private relojMostrar: ReturnType<typeof setTimeout> | null = null;
  private relojLento: ReturnType<typeof setTimeout> | null = null;
  private relojTope: ReturnType<typeof setTimeout> | null = null;
  private esperandoVista = false;
  private rutaAnterior = '';
  private readonly router = inject(Router);

  constructor(private ui: Ui) {
    effect(() => {
      const n = this.ui.pendientes();
      if (n > 0) {
        if (!this.relojMostrar && !this.visible()) {
          this.relojMostrar = setTimeout(() => {
            this.relojMostrar = null;
            this.accion.set(this.acciones[Math.floor(Math.random() * this.acciones.length)]);
            this.visible.set(true);
          }, 1500);
          this.relojLento = setTimeout(() => { this.dormido.set(Date.now() - this.ui.ultimaRespuesta > 15 * 60_000); this.lento.set(true); }, 6000);
        }
      } else {
        this.parar();
        // Ya llegaron los datos de la pantalla nueva: se muestra (esperando un cuadro para que se dibuje)
        if (this.esperandoVista) setTimeout(() => this.ui.pendientes() === 0 && this.mostrarVista(), 16);
      }
    });

    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const ruta = e.urlAfterRedirects.split(/[?#]/)[0];
      const cambio = ruta !== this.rutaAnterior;
      this.rutaAnterior = ruta;
      // Solo al cambiar de pantalla (no al cambiar un filtro o una pestaña de la misma pantalla)
      if (cambio) this.esperarVista();
    });
    inject(DestroyRef).onDestroy(() => this.mostrarVista());
  }

  private esperarVista(): void {
    if (typeof document === 'undefined') return;
    // Se esconde el contenido apenas cambia la pantalla, antes de que se dibuje vacío
    this.esperandoVista = true;
    document.documentElement.classList.add('cargando-vista');
    if (this.relojTope) clearTimeout(this.relojTope);
    // Por si algún pedido no termina nunca: a los 10 s se muestra igual
    this.relojTope = setTimeout(() => this.mostrarVista(), 10000);
    // Cuando la pantalla nueva ya se creó (y pidió sus datos), se decide
    setTimeout(() => {
      if (!this.esperandoVista) return;
      if (this.ui.pendientes() === 0) { this.mostrarVista(false); return; } // datos guardados: sale al toque
      const main = document.querySelector('main.pagina') as HTMLElement | null;
      if (!main) { this.mostrarVista(false); return; }
      const r = main.getBoundingClientRect();
      const st = getComputedStyle(main);
      const pl = parseFloat(st.paddingLeft), pr = parseFloat(st.paddingRight), pt = parseFloat(st.paddingTop);
      const width = r.width - pl - pr;
      this.caja.set({
        top: r.top + window.scrollY + pt,
        left: r.left + window.scrollX + pl,
        width,
        height: Math.max(320, Math.min(window.innerHeight - r.top - pt - 40, 900)),
        ancho: width >= 640,
      });
    }, 30);
  }

  private mostrarVista(animar = true): void {
    if (this.relojTope) clearTimeout(this.relojTope);
    this.relojTope = null;
    if (!this.esperandoVista) return;
    this.esperandoVista = false;
    this.caja.set(null);
    const html = document.documentElement;
    html.classList.remove('cargando-vista');
    if (!animar) return;
    html.classList.add('vista-aparece');
    setTimeout(() => html.classList.remove('vista-aparece'), 320);
  }

  private parar(): void {
    if (this.relojMostrar) clearTimeout(this.relojMostrar);
    if (this.relojLento) clearTimeout(this.relojLento);
    this.relojMostrar = this.relojLento = null;
    this.visible.set(false);
    this.lento.set(false);
  }

  ngOnDestroy(): void {
    this.parar();
  }
}
