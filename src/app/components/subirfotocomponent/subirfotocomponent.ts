import { ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Cloudinaryservice } from '../../services/cloudinaryservice';

// Botón «Tomar o elegir foto»: sube la foto a Cloudinary y devuelve el link.
// Uso: <app-subirfotocomponent carpeta="zonas" [(url)]="fotoUrl" />
@Component({
  selector: 'app-subirfotocomponent',
  imports: [FormsModule, MatIconModule],
  templateUrl: './subirfotocomponent.html',
  styleUrl: './subirfotocomponent.css',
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
