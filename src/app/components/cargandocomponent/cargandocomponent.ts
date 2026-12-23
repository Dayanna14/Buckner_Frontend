import { Component, OnDestroy, effect, signal } from '@angular/core';
import { Ui } from '../../services/uiservice';
import { AccionMascota, Mascotacomponent } from '../mascotacomponent/mascotacomponent';

// Indicador de carga: la mascota haciendo sus tareas mientras el backend responde.
// Aparece solo si la espera pasa de medio segundo; si pasa de 6 s avisa que el servidor
// está despertando (en el plan gratis de Render se duerme si nadie lo usa).
@Component({
  selector: 'app-cargandocomponent',
  imports: [Mascotacomponent],
  templateUrl: './cargandocomponent.html',
  styleUrl: './cargandocomponent.css',
})
export class Cargandocomponent implements OnDestroy {
  visible = signal(false);
  lento = signal(false);
  accion = signal<AccionMascota>('barrer');

  private readonly acciones: AccionMascota[] = ['barrer', 'cocinar', 'compras', 'basura'];
  private relojMostrar: ReturnType<typeof setTimeout> | null = null;
  private relojLento: ReturnType<typeof setTimeout> | null = null;

  constructor(private ui: Ui) {
    effect(() => {
      if (this.ui.pendientes() > 0) {
        if (!this.relojMostrar && !this.visible()) {
          this.relojMostrar = setTimeout(() => {
            this.relojMostrar = null;
            this.accion.set(this.acciones[Math.floor(Math.random() * this.acciones.length)]);
            this.visible.set(true);
          }, 500);
          this.relojLento = setTimeout(() => this.lento.set(true), 6000);
        }
      } else {
        this.parar();
      }
    });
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
