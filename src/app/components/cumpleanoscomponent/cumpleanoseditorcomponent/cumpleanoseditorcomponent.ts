import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Usersservice } from '../../../services/usersservice';
import { Ui } from '../../../services/uiservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { textoError } from '../../usuarioscomponent/usuarias-util';
import { MESES_CUMPLE, diasDelMes } from '../cumpleanos-util';

// Poner o cambiar un cumpleaños (día y mes): cada una el suyo en Mi perfil; la administración, desde la ficha
@Component({
  selector: 'app-cumpleanoseditorcomponent',
  imports: [MatIconModule],
  templateUrl: './cumpleanoseditorcomponent.html',
  styleUrl: './cumpleanoseditorcomponent.css',
})
export class Cumpleanoseditorcomponent {
  private readonly uS = inject(Usersservice);
  private readonly ui = inject(Ui);

  usuaria = input.required<UsersListDTO>();
  guardado = output<string | null>();

  readonly meses = MESES_CUMPLE;
  dia = signal(0);
  mes = signal(0);
  guardando = signal(false);
  private actual = signal<string | null>(null);
  readonly dias = computed(() => Array.from({ length: diasDelMes(this.mes()) }, (_, i) => i + 1));
  readonly valor = computed(() => this.dia() && this.mes() ? `${String(this.mes()).padStart(2, '0')}-${String(this.dia()).padStart(2, '0')}` : '');
  readonly puedeGuardar = computed(() => !!this.valor() && this.valor() !== this.actual() && !this.guardando());
  readonly tiene = computed(() => !!this.actual());

  constructor() {
    effect(() => this.poner(this.usuaria().cumpleanos ?? null));
  }

  private poner(v: string | null): void {
    this.actual.set(v);
    const [m, d] = (v ?? '0-0').split('-').map(Number);
    this.mes.set(m); this.dia.set(d);
  }

  elegirMes(v: string): void {
    this.mes.set(Number(v));
    if (this.dia() > diasDelMes(this.mes())) this.dia.set(0);
  }

  guardar(v: string | null): void {
    this.guardando.set(true);
    this.uS.cambiarCumpleanos(this.usuaria().id, v).subscribe({
      next: () => { this.guardando.set(false); this.poner(v); this.ui.exito(v ? 'Cumpleaños guardado 🎂' : 'Cumpleaños borrado'); this.guardado.emit(v); },
      error: (e) => { this.guardando.set(false); this.ui.error(textoError(e, 'No se pudo guardar el cumpleaños.')); },
    });
  }
}
