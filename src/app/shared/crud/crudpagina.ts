import { Component, EnvironmentInjector, OnInit, inject, runInInjectionContext, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Crudcomponent, ConfigCrud } from './crud';
import { Pestana, Pestanascomponent } from '../pestanas/pestanas';

// Página de un módulo: pestañas + tabla con panel (app-crud).
// La ruta dice qué pestañas y qué configuración usa:
//   { path: 'zonas', component: Crudpaginacomponent, data: { pestanas: PESTANAS_ZONAS, config: configZonas } }
// configX() es una función que usa inject() para sus servicios, igual que un componente.
@Component({
  selector: 'app-crudpagina',
  imports: [Crudcomponent, Pestanascomponent],
  template: `
    <main class="pagina">
      @if (pestanas.length) { <app-pestanas [pestanas]="pestanas"></app-pestanas> }
      @if (config(); as c) { <app-crud [config]="c"></app-crud> }
    </main>
  `,
})
export class Crudpaginacomponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(EnvironmentInjector);
  pestanas: Pestana[] = [];
  readonly config = signal<ConfigCrud | null>(null);

  ngOnInit(): void {
    const d = this.route.snapshot.data;
    this.pestanas = d['pestanas'] ?? [];
    const fabrica = d['config'] as () => ConfigCrud;
    this.config.set(runInInjectionContext(this.injector, fabrica));
  }
}
