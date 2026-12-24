import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { hoyISO, iniciales, yoDe } from '../../usuarioscomponent/usuarias-util';
import { proximosCumples } from '../cumpleanos-util';

// Próximos cumpleaños de la casa: en Inicio y en el Panel. Si es hoy, se celebra
@Component({
  selector: 'app-cumpleanosproximoscomponent',
  imports: [RouterLink, MatIconModule],
  templateUrl: './cumpleanosproximoscomponent.html',
  styleUrl: './cumpleanosproximoscomponent.css',
})
export class Cumpleanosproximoscomponent implements OnInit {
  private readonly uS = inject(Usersservice);
  private usuarias = signal<UsersListDTO[]>([]);
  readonly iniciales = iniciales;
  listo = signal(false);

  private readonly todos = computed(() => proximosCumples(this.usuarias(), hoyISO()));
  readonly cumples = computed(() => this.todos().slice(0, 4));
  readonly yo = computed(() => yoDe(this.usuarias()));
  readonly faltaElMio = computed(() => !!this.yo() && !this.yo()!.cumpleanos);
  readonly titulo = computed(() => {
    const hoy = this.todos().filter((c) => c.dias === 0);
    if (!hoy.length) return 'Próximos cumpleaños';
    if (hoy.some((c) => c.id === this.yo()?.id)) return `¡Feliz cumpleaños, ${this.yo()!.apodo}! 🎉`;
    return `¡Hoy cumple ${hoy.map((c) => c.apodo).join(' y ')}! 🎉`;
  });

  ngOnInit(): void {
    this.uS.list().subscribe({ next: (u) => { this.usuarias.set(u); this.listo.set(true); }, error: () => {} });
  }
}
