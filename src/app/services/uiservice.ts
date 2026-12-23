import { Injectable, signal } from '@angular/core';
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
  // Pedidos al backend que todavía no responden (los cuenta el interceptor de carga)
  readonly pendientes = signal(0);

  // ---- Instalar como app (PWA) ----
  // El navegador avisa que se puede instalar; guardamos ese aviso para usarlo con un botón propio
  private avisoInstalar: { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> } | null = null;
  readonly instalable = signal(false);
  readonly instalada = signal(false);
  readonly esIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

  constructor(private snack: MatSnackBar, private dialog: MatDialog) {
    if (typeof window === 'undefined') return;
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    this.instalada.set(standalone);
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.avisoInstalar = e as unknown as typeof this.avisoInstalar;
      this.instalable.set(true);
    });
    window.addEventListener('appinstalled', () => {
      this.avisoInstalar = null;
      this.instalable.set(false);
      this.instalada.set(true);
      this.exito('¡Listo! RedBeca ya está en tu pantalla de inicio.');
    });
  }

  /** Abre la ventanita del navegador para instalar RedBeca. */
  async instalar(): Promise<void> {
    const a = this.avisoInstalar;
    if (!a) return;
    await a.prompt();
    const r = await a.userChoice;
    if (r.outcome === 'accepted') this.instalable.set(false);
    this.avisoInstalar = null;
  }

  // Hay una versión nueva de la app lista: se ofrece actualizar sin cortar lo que esté haciendo
  nuevaVersion(): void {
    this.snack.open('Hay una versión nueva de RedBeca ✨', 'Actualizar', { horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-exito'] })
      .onAction().subscribe(() => document.location.reload());
  }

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
