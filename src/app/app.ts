import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { Cargandocomponent } from './components/cargandocomponent/cargandocomponent';
import { Ui } from './services/uiservice';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Cargandocomponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('RedBeca');
  private readonly sw = inject(SwUpdate);
  private readonly ui = inject(Ui);
  private readonly inicio = Date.now();

  constructor() {
    // La app instalada guarda una copia para abrir rápido. Cuando publicamos una versión nueva:
    // si se detecta al abrir (primeros 10 s), se recarga sola; si no, se avisa con un botón para no cortar lo que esté haciendo.
    if (!this.sw.isEnabled) return;
    this.sw.versionUpdates.pipe(filter((e) => e.type === 'VERSION_READY')).subscribe(() => {
      if (Date.now() - this.inicio < 10000) { document.location.reload(); return; }
      this.ui.nuevaVersion();
    });
    // Revisa al abrir y cada vez que vuelve a la app
    void this.sw.checkForUpdate().catch(() => {});
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.sw.checkForUpdate().catch(() => {});
    });
  }
}
