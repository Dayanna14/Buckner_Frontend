import { ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Cloudinaryservice } from '../../services/cloudinaryservice';

// Botón «Tomar o elegir foto»: sube la foto a Cloudinary y devuelve el link.
// Uso: <app-subirfotocomponent carpeta="zonas" [(url)]="fotoUrl" />
@Component({
  selector: 'app-subirfotocomponent',
  imports: [FormsModule, MatIconModule],
  template: `
    <div class="subir">
      @if (url) {
        <div class="vista">
          <img [src]="url" alt="Foto subida" />
          @if (!deshabilitado) {
            <button type="button" class="quitar" (click)="cambiar('')" aria-label="Quitar foto"><mat-icon>close</mat-icon></button>
          }
        </div>
        <p class="ok"><mat-icon>check_circle</mat-icon> Foto subida</p>
      } @else if (cloud.configurado) {
        <label class="boton" [class.ocupado]="subiendo || deshabilitado">
          <mat-icon>{{ subiendo ? 'hourglass_top' : 'photo_camera' }}</mat-icon>
          {{ subiendo ? 'Subiendo foto…' : 'Tomar o elegir foto' }}
          <input type="file" accept="image/*" capture="environment" (change)="elegida($event)" [disabled]="subiendo || deshabilitado" hidden />
        </label>
        @if (error) { <p class="error">{{ error }}</p> }
      } @else {
        <!-- Sin Cloudinary configurado: se pega el link como antes -->
        <input class="link" type="url" [ngModel]="url" (ngModelChange)="cambiar($event)" [disabled]="deshabilitado" placeholder="Link de la foto (opcional)" />
      }
    </div>
  `,
  styles: `
    .subir { display: flex; flex-direction: column; gap: 8px; }
    .boton { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 16px; border-radius: 16px; cursor: pointer;
      border: 1px dashed rgba(203, 162, 234, 0.6); background: rgba(203, 162, 234, 0.1); color: var(--rb-blanco); font-weight: 700; }
    .boton.ocupado { opacity: 0.6; pointer-events: none; }
    .vista { position: relative; border-radius: 16px; overflow: hidden; max-height: 220px; }
    .vista img { width: 100%; max-height: 220px; object-fit: cover; display: block; }
    .quitar { position: absolute; top: 8px; right: 8px; border: none; border-radius: 999px; width: 32px; height: 32px; display: grid; place-items: center;
      background: rgba(16, 28, 41, 0.75); color: #fff; cursor: pointer; }
    .ok { display: flex; align-items: center; gap: 6px; margin: 0; color: var(--rb-exito); font-size: 13px; font-weight: 700; }
    .ok mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .error { margin: 0; color: var(--rb-error); font-size: 13px; }
    .link { padding: 12px 14px; border-radius: 16px; border: 1px solid rgba(159, 179, 209, 0.3); background: transparent; color: inherit; font: inherit; }
  `,
})
export class Subirfotocomponent {
  @Input() url: string = '';
  @Output() urlChange = new EventEmitter<string>();
  @Input() carpeta: string = 'otros';
  @Input() deshabilitado: boolean = false;
  subiendo: boolean = false;
  error: string = '';

  constructor(public cloud: Cloudinaryservice, private cdr: ChangeDetectorRef) {}

  elegida(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (archivo.size > 10 * 1024 * 1024) {
      this.error = 'La foto pesa más de 10 MB. Elige otra.';
      return;
    }
    this.subiendo = true;
    this.error = '';
    this.cloud.subir(archivo, this.carpeta).subscribe({
      next: (link) => { this.subiendo = false; this.cambiar(link); },
      error: () => { this.subiendo = false; this.error = 'No se pudo subir la foto. Prueba otra vez.'; this.cdr.detectChanges(); },
    });
  }

  cambiar(link: string): void {
    this.url = link;
    this.urlChange.emit(link);
    this.cdr.detectChanges();
  }
}
