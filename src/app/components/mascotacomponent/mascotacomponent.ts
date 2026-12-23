import { Component, OnDestroy, OnInit, computed, input, signal } from '@angular/core';

// Lo que puede estar haciendo la mascota (6 fotogramas cada una, en img/mascota/fotogramas)
export type AccionMascota = 'barrer' | 'basura' | 'cocinar' | 'compras' | 'saludo';

// Mascota de RedBeca animada: pasa sus 6 fotogramas en bucle.
// Si la persona pidió menos movimiento en su equipo, se queda quieta en el primero.
@Component({
  selector: 'app-mascotacomponent',
  imports: [],
  templateUrl: './mascotacomponent.html',
  styleUrl: './mascotacomponent.css',
  host: { '[style.--alto.px]': 'alto()' },
})
export class Mascotacomponent implements OnInit, OnDestroy {
  accion = input<AccionMascota>('saludo');
  animada = input(true);
  // Alto en píxeles; el ancho se ajusta solo
  alto = input(120);

  private cuadro = signal(1);
  private reloj: ReturnType<typeof setInterval> | null = null;

  src = computed(() => `img/mascota/fotogramas/${this.accion()}${this.cuadro()}.webp`);
  ngOnInit(): void {
    const quieta = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (this.animada() && !quieta) {
      // Los 6 fotogramas se cargan antes para que la animación no parpadee
      for (let i = 1; i <= 6; i++) new Image().src = `img/mascota/fotogramas/${this.accion()}${i}.webp`;
      this.reloj = setInterval(() => this.cuadro.update((c) => (c % 6) + 1), 170);
    }
  }

  ngOnDestroy(): void {
    if (this.reloj) clearInterval(this.reloj);
  }
}
