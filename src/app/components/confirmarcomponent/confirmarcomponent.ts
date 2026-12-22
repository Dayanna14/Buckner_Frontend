import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface Confirmacion {
  titulo: string;
  detalle: string;
  boton: string;
  peligro?: boolean; // botón rojo (eliminar, dar de baja)
}

// Diálogo "¿Seguro?" del mockup 05_modulo_46
@Component({
  selector: 'app-confirmar',
  imports: [MatDialogModule, MatIconModule],
  templateUrl: './confirmarcomponent.html',
  styleUrl: './confirmarcomponent.css',
})
export class Confirmarcomponent {
  readonly d = inject<Confirmacion>(MAT_DIALOG_DATA);
}
