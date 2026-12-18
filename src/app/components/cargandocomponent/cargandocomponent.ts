import { Component, Input } from '@angular/core';

// Mientras llegan los datos: tarjetas grises que brillan (skeleton)
@Component({
  selector: 'app-cargando',
  template: `
    <div class="esqueletos" [class.grilla]="grilla" role="status" aria-label="Cargando">
      @for (i of filas; track i) {
        <div class="esqueleto">
          <span class="circulo"></span>
          <span class="lineas"><span class="linea larga"></span><span class="linea corta"></span></span>
        </div>
      }
    </div>
  `,
  styles: `
    .esqueletos { display: flex; flex-direction: column; gap: 12px; }
    .esqueleto {
      display: flex; align-items: center; gap: 14px;
      padding: 18px; border-radius: 16px;
      background: var(--rb-indigo-profundo);
    }
    .circulo { flex-shrink: 0; width: 40px; height: 40px; border-radius: 12px; }
    .lineas { flex: 1; display: flex; flex-direction: column; gap: 8px; }
    .linea { height: 12px; border-radius: 999px; }
    .larga { width: 70%; }
    .corta { width: 40%; }
    .circulo, .linea {
      background: linear-gradient(90deg,
        color-mix(in srgb, var(--rb-niebla) 8%, transparent) 0%,
        color-mix(in srgb, var(--rb-niebla) 18%, transparent) 50%,
        color-mix(in srgb, var(--rb-niebla) 8%, transparent) 100%);
      background-size: 200% 100%;
      animation: brillo 1.3s ease-in-out infinite;
    }
    @keyframes brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .circulo, .linea { animation: none; } }
    @media (min-width: 1024px) {
      .grilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
    }
  `,
})
export class Cargandocomponent {
  filas: number[] = [1, 2, 3, 4];
  @Input() grilla = false;
  @Input() set cantidad(n: number) { this.filas = Array.from({ length: n }, (_, i) => i); }
}
