import { Component } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

// Privacidad: qué datos guarda RedBeca, para qué, quién los ve y cómo pedir cambios (Ley 29733).
// Es pública para poder leerla antes de crear la cuenta.
@Component({
  selector: 'app-privacidadcomponent',
  imports: [RouterLink, MatIconModule],
  templateUrl: './privacidadcomponent.html',
  styleUrl: './privacidadcomponent.css',
})
export class Privacidadcomponent {
  actualizado: string = '23 de diciembre de 2026';

  constructor(private location: Location) {}

  volver(): void {
    if (history.length > 1) this.location.back();
    else location.assign('/');
  }
}
