import { Component, Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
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
  styleUrls: ['./modulo.css'],
  template: `
    <div class="dlg">
      <span class="grande" [class.mal]="d.peligro"><mat-icon>{{ d.peligro ? 'delete' : 'help' }}</mat-icon></span>
      <h2>{{ d.titulo }}</h2>
      <p>{{ d.detalle }}</p>
      <div class="pie">
        <button type="button" class="btn sec" [mat-dialog-close]="false">Cancelar</button>
        <button type="button" class="btn" [class.mal]="d.peligro" [mat-dialog-close]="true">{{ d.boton }}</button>
      </div>
    </div>
  `,
})
export class Confirmarcomponent {
  readonly d = inject<Confirmacion>(MAT_DIALOG_DATA);
}

// Avisos (toasts) y confirmaciones con el mismo estilo en todas las pantallas
@Injectable({ providedIn: 'root' })
export class Ui {
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  exito(texto: string): void {
    this.snack.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-exito'] });
  }

  error(texto: string): void {
    this.snack.open(texto, 'Cerrar', { duration: 6000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-error'] });
  }

  confirmar(c: Confirmacion): Observable<boolean> {
    return this.dialog.open(Confirmarcomponent, { data: c, width: '420px', panelClass: 'dlg-rb' }).afterClosed().pipe(map((r) => r === true));
  }
}
