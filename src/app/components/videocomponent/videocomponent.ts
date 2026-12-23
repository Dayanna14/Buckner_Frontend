import { Component, HostListener, computed, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';
import { videoDe } from '../cocina/videos-util';

// Botón «Ver cómo se prepara» de un plato. Abre el video dentro de la app
// (YouTube en modo sin cookies), así no hace falta salir de RedBeca ni tener cuenta.
// Si el plato no tiene video, no muestra nada.
@Component({
  selector: 'app-videocomponent',
  imports: [MatIconModule],
  templateUrl: './videocomponent.html',
  styleUrl: './videocomponent.css',
})
export class Videocomponent {
  plato = input<string | null | undefined>('');
  chico = input(false);

  readonly video = computed(() => videoDe(this.plato()));
  abierto = signal(false);
  url = signal<SafeResourceUrl | null>(null);

  constructor(private san: DomSanitizer) {}

  abrir(e?: Event): void {
    e?.preventDefault();
    e?.stopPropagation();
    const v = this.video();
    if (!v) return;
    // La dirección sale de nuestra propia lista (videos-util), no de lo que escribe alguien
    this.url.set(this.san.bypassSecurityTrustResourceUrl(v.embed));
    this.abierto.set(true);
  }

  cerrar(): void {
    this.abierto.set(false);
    this.url.set(null); // corta el video al cerrar
  }

  @HostListener('document:keydown.escape')
  alEscape(): void {
    if (this.abierto()) this.cerrar();
  }
}
