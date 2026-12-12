import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Menucomponent } from '../menucomponent/menucomponent';
import { Loginservice } from '../../services/loginservice';
import { Usersservice } from '../../services/usersservice';

// Inicio único: la chica ve "Hoy" y la asistenta ve el "Resumen" (como el dashboard de Eco)
@Component({
  selector: 'app-iniciocomponent',
  imports: [Menucomponent, DatePipe],
  templateUrl: './iniciocomponent.html',
  styleUrl: './iniciocomponent.css',
})
export class Iniciocomponent implements OnInit {
  private readonly auth = inject(Loginservice);
  private readonly uS = inject(Usersservice);

  readonly esAdmin = this.auth.hasAnyRole(['ADMIN']);
  readonly hoy = new Date();
  apodo = this.auth.getUsername();

  ngOnInit(): void {
    this.uS.yo().subscribe({
      next: (yo) => (this.apodo = yo.apodo || this.apodo),
      error: () => {},
    });
  }

  get saludoHora(): string {
    const h = this.hoy.getHours();
    if (h < 12) return 'Buenos días';
    if (h < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }
}
