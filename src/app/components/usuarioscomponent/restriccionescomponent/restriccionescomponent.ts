import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { Crudcomponent, ConfigCrud } from '../../crudcomponent/crudcomponent';
import { Pestanascomponent, PESTANAS_USUARIAS } from '../../pestanascomponent/pestanascomponent';
import { Restriccionservice } from '../../../services/restriccionservice';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { apodoDe, opcionesUsuarias } from '../usuarias-util';

// Mockup 05_modulo_04: Restricciones alimentarias · /api/restricciones
@Component({
  selector: 'app-restriccionescomponent',
  imports: [Crudcomponent, Pestanascomponent],
  templateUrl: './restriccionescomponent.html',
  styleUrl: './restriccionescomponent.css',
})
export class Restriccionescomponent implements OnInit {
  private readonly rS = inject(Restriccionservice);
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_USUARIAS;
  readonly config = signal<ConfigCrud | null>(null);
  private usuarias: UsersListDTO[] = [];

  ngOnInit(): void {
    this.config.set({
      volver: { texto: 'Configuración', ruta: '/configuracion' },
      icono: 'no_food',
      titulo: 'Restricciones alimentarias',
      subtitulo: 'Alergias, intolerancias y dietas que se cuidan al armar el menú.',
      nuevoTexto: 'Nueva restricción',
      nombre: 'restricción',
      idCampo: 'idRestriccion',
      columnas: [
        { campo: 'usuaria', titulo: 'Usuaria', valor: (r) => apodoDe(this.usuarias, r.idUsuario) },
        { campo: 'descripcion', titulo: 'Descripción' },
        { campo: 'observaciones', titulo: 'Observaciones' },
        { campo: 'activa', titulo: 'Activa', tipo: 'si-no' },
      ],
      campos: [
        { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, completo: true, opciones: () => opcionesUsuarias(this.usuarias) },
        { campo: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true, max: 100, completo: true,
          sugerencias: ['Sin lactosa', 'Vegetariana', 'Alergia al maní', 'Celiaquía (sin gluten)', 'Alergia a mariscos'] },
        { campo: 'observaciones', label: 'Observaciones', tipo: 'area', max: 250 },
        { campo: 'activa', label: 'Activa', tipo: 'si-no', ayuda: 'Si la apagas, ya no se tiene en cuenta en el menú.' },
      ],
      filtros: [
        { texto: 'Por usuaria', opciones: () => opcionesUsuarias(this.usuarias, false), cumple: (r, v) => String(r.idUsuario) === String(v) },
        { texto: 'Activas', opciones: () => [{ valor: 'si', texto: 'Activas' }, { valor: 'no', texto: 'Inactivas' }], cumple: (r, v) => (v === 'si') === !!r.activa },
      ],
      buscarEn: (r) => `${apodoDe(this.usuarias, r.idUsuario)} ${r.descripcion} ${r.observaciones ?? ''}`,
      subtituloPanel: (r) => `Usuaria: ${apodoDe(this.usuarias, r.idUsuario)}`,
      listar: () => forkJoin({ lista: this.rS.list(), usuarias: this.uS.list() }).pipe(
        map(({ lista, usuarias }) => {
          this.usuarias = usuarias;
          this.ultima = lista;
          return lista.sort((a, b) => apodoDe(usuarias, a.idUsuario).localeCompare(apodoDe(usuarias, b.idUsuario)));
        })),
      guardar: (r, esNuevo) => (esNuevo ? this.rS.insert({ ...r, idRestriccion: null }) : this.rS.update(r)),
      eliminar: (r) => this.rS.delete(r.idRestriccion),
      validar: (r) => {
        const repetida = this.lista().some((x) => x.idUsuario === r.idUsuario && x.idRestriccion !== r.idRestriccion
          && x.descripcion?.trim().toLowerCase() === r.descripcion?.trim().toLowerCase());
        return repetida ? 'Esa usuaria ya tiene registrada esa restricción.' : null;
      },
      mensajeGuardado: (esNuevo) => (esNuevo ? 'Restricción registrada.' : 'Restricción actualizada.'),
    });
  }

  // Lista cargada (para no repetir restricciones)
  private ultima: any[] = [];
  private lista(): any[] {
    return this.ultima;
  }
}
