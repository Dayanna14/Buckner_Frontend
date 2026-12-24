import { Component, computed, inject, input, model, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Fotosservice } from '../../services/fotosservice';

// Tomar o elegir fotos de la casa. Uso: <app-fotoscasacomponent carpeta="cocina" [max]="4" [(fotos)]="fotos" />
@Component({
  selector: 'app-fotoscasacomponent',
  imports: [MatIconModule],
  templateUrl: './fotoscasacomponent.html',
  styleUrl: './fotoscasacomponent.css',
})
export class Fotoscasacomponent {
  private readonly fotosS = inject(Fotosservice);
  readonly carpeta = input('casa');
  readonly max = input(1);
  readonly fotos = model<string[]>([]);
  readonly subiendo = signal(0);
  readonly error = signal('');
  readonly hayLugar = computed(() => this.fotos().length + this.subiendo() < this.max());

  elegir(ev: Event): void {
    const entrada = ev.target as HTMLInputElement;
    const archivos = Array.from(entrada.files ?? []);
    entrada.value = '';
    this.error.set('');
    for (const f of archivos.slice(0, this.max() - this.fotos().length - this.subiendo())) {
      if (!f.type.startsWith('image/')) { this.error.set('Ese archivo no es una foto.'); continue; }
      this.subiendo.update((n) => n + 1);
      this.fotosS.subir(f, this.carpeta()).subscribe({
        next: (url) => { this.subiendo.update((n) => n - 1); this.fotos.update((l) => [...l, url]); },
        error: () => { this.subiendo.update((n) => n - 1); this.error.set('No se pudo subir la foto. Revisa tu conexión e intenta otra vez.'); },
      });
    }
  }

  quitar(url: string): void {
    this.fotos.update((l) => l.filter((x) => x !== url));
  }
}
