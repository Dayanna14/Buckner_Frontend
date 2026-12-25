import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MENSAJE_AVISOS, Pushservice } from '../../services/pushservice';
import { Ui } from '../../services/uiservice';

// Tarjeta «Activa los avisos»: en Inicio queda visible hasta que los active; en Mi perfil sirve para probarlos
@Component({
  selector: 'app-avisoscelularcomponent',
  imports: [MatIconModule],
  templateUrl: './avisoscelularcomponent.html',
  styleUrl: './avisoscelularcomponent.css',
})
export class Avisoscelularcomponent {
  readonly pS = inject(Pushservice);
  readonly ui = inject(Ui);
  ocupado = signal(false);
  texto = computed(() => ({ '': 'Activando…', permiso: 'Esperando tu permiso…', servidor: 'Conectando…', equipo: 'Preparando este equipo…' })[this.pS.paso()]);

  async activar(): Promise<void> {
    this.ocupado.set(true);
    const r = await this.pS.activar();
    this.ocupado.set(false);
    if (r === 'ok') this.ui.exito('Avisos activados. Te mandamos uno de prueba.');
    else this.ui.error(MENSAJE_AVISOS[r]);
  }

  probar(): void {
    this.pS.probar().subscribe({
      next: () => this.ui.exito('Te mandamos un aviso de prueba.'),
      error: () => this.ui.error('No se pudo mandar la prueba.'),
    });
  }
}
