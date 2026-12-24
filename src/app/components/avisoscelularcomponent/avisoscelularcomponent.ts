import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Pushservice } from '../../services/pushservice';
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

  async activar(): Promise<void> {
    this.ocupado.set(true);
    const ok = await this.pS.activar();
    this.ocupado.set(false);
    if (ok) this.ui.exito('Avisos activados. Te mandamos uno de prueba.');
    else this.ui.error(this.pS.estado() === 'bloqueado' ? 'El navegador tiene bloqueados los avisos de RedBeca.' : 'No se activaron. Inténtalo otra vez y toca «Permitir».');
  }

  probar(): void {
    this.pS.probar().subscribe({
      next: () => this.ui.exito('Te mandamos un aviso de prueba.'),
      error: () => this.ui.error('No se pudo mandar la prueba.'),
    });
  }
}
