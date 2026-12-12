import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Loginservice } from '../../services/loginservice';

// Pantalla temporal para probar el login: luego será "Hoy" (chicas) o "Resumen" (admin)
@Component({
  selector: 'app-iniciocomponent',
  imports: [MatButtonModule],
  templateUrl: './iniciocomponent.html',
  styleUrl: './iniciocomponent.css',
})
export class Iniciocomponent {
  private readonly auth = inject(Loginservice);
  private readonly router = inject(Router);

  readonly username = this.auth.getUsername();
  readonly roles = this.auth.getRoles();

  cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
