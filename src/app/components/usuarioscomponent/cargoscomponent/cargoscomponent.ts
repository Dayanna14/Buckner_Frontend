import { CARGOS_SUGERIDOS } from '../usuarias-util';
import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { Crudcomponent, ConfigCrud } from '../../crudcomponent/crudcomponent';
import { Pestanascomponent, PESTANAS_USUARIAS } from '../../pestanascomponent/pestanascomponent';
import { Cargoservice } from '../../../services/cargoservice';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { hoyISO, opcionesUsuarias } from '../usuarias-util';

// Vigente si ya empezó y no terminó
function vigente(c: any): boolean {
  const hoy = hoyISO();
  return c.fechaInicio <= hoy && (!c.fechaFin || c.fechaFin >= hoy);
}

// Mockup 05_modulo_03: Cargos institucionales · /api/cargos-institucionales
@Component({
  selector: 'app-cargoscomponent',
  imports: [Crudcomponent, Pestanascomponent],
  templateUrl: './cargoscomponent.html',
  styleUrl: './cargoscomponent.css',
})
export class Cargoscomponent implements OnInit {
  private readonly cS = inject(Cargoservice);
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_USUARIAS;
  readonly config = signal<ConfigCrud | null>(null);
  private usuarias: UsersListDTO[] = [];

  ngOnInit(): void {
    this.config.set({
      volver: { texto: 'Configuración', ruta: '/configuracion' },
      icono: 'badge',
      titulo: 'Cargos institucionales',
      subtitulo: 'Responsabilidades de cada usuaria en la casa y por cuánto tiempo.',
      nuevoTexto: 'Asignar cargo',
      nombre: 'cargo',
      idCampo: 'idCargo',
      columnas: [
        { campo: 'apodoUsuario', titulo: 'Usuaria' },
        { campo: 'nombreCargo', titulo: 'Cargo' },
        { campo: 'fechaInicio', titulo: 'Inicio', tipo: 'fecha' },
        { campo: 'fechaFin', titulo: 'Fin', tipo: 'fecha' },
        { campo: 'estado', titulo: 'Estado', tipo: 'chip', valor: (c) => (vigente(c) ? 'VIGENTE' : c.fechaInicio > hoyISO() ? 'PRÓXIMO' : 'TERMINADO'),
          chip: (c) => (vigente(c) ? 't-ok' : c.fechaInicio > hoyISO() ? 't-pro' : 't-rev') },
      ],
      campos: [
        { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, completo: true, opciones: () => opcionesUsuarias(this.usuarias) },
        { campo: 'nombreCargo', label: 'Cargo', tipo: 'texto', requerido: true, max: 40, completo: true,
          sugerencias: CARGOS_SUGERIDOS },
        { campo: 'fechaInicio', label: 'Fecha de inicio', tipo: 'fecha', requerido: true, porDefecto: hoyISO },
        { campo: 'fechaFin', label: 'Fecha de fin', tipo: 'fecha', ayuda: 'Déjala vacía si no tiene fecha de fin.' },
      ],
      filtros: [
        { texto: 'Por usuaria', opciones: () => opcionesUsuarias(this.usuarias, false), cumple: (c, v) => String(c.idUsuario) === String(v) },
        { texto: 'Vigentes', opciones: () => [{ valor: 'si', texto: 'Vigentes' }, { valor: 'no', texto: 'No vigentes' }], cumple: (c, v) => (v === 'si') === vigente(c) },
      ],
      buscarEn: (c) => `${c.apodoUsuario} ${c.nombreCargo}`,
      subtituloPanel: (c) => `Usuaria: ${c.apodoUsuario}`,
      listar: () => forkJoin({ cargos: this.cS.list(), usuarias: this.uS.list() }).pipe(
        map(({ cargos, usuarias }) => {
          this.usuarias = usuarias;
          return cargos.sort((a, b) => (b.fechaInicio ?? '').localeCompare(a.fechaInicio ?? ''));
        })),
      guardar: (c, esNuevo) => (esNuevo ? this.cS.insert({ ...c, idCargo: null }) : this.cS.update(c)),
      eliminar: (c) => this.cS.delete(c.idCargo),
      validar: (c) => {
        if (/^(DELEGADA|ADMIN|ADMINISTRATIVO|USUARIA)S?$/i.test((c.nombreCargo ?? '').trim())) return 'DELEGADA no es un cargo: es un rol que se da desde Periodos de delegada.';
        if (c.fechaFin && c.fechaFin < c.fechaInicio) return 'La fecha de fin no puede ser anterior a la fecha de inicio.';
        const u = this.usuarias.find((x) => x.id === c.idUsuario);
        if (u?.fechaIngreso && c.fechaInicio < u.fechaIngreso) return `El cargo no puede empezar antes de que ${u.apodo} ingresara.`;
        return null;
      },
      mensajeGuardado: (esNuevo) => (esNuevo ? 'Cargo asignado.' : 'Cargo actualizado.'),
    });
  }
}
