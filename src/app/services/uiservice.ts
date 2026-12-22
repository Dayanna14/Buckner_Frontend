import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Confirmacion, Confirmarcomponent } from '../components/confirmarcomponent/confirmarcomponent';

export type { Confirmacion };

// Avisos (toasts) y confirmaciones con el mismo estilo en todas las pantallas
@Injectable({
  providedIn: 'root',
})
export class Ui {
  constructor(private snack: MatSnackBar, private dialog: MatDialog) {}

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
