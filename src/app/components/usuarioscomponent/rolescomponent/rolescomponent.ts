import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin, map, throwError } from 'rxjs';
import { Crudcomponent, ConfigCrud } from '../../crudcomponent/crudcomponent';
import { Pestanascomponent, PESTANAS_USUARIAS } from '../../pestanascomponent/pestanascomponent';
import { Roleservice } from '../../../services/roleservice';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { apodoDe, opcionesUsuarias, yoDe } from '../usuarias-util';

const ROLES = [
  { valor: 'USUARIA', texto: 'Usuaria' },
  { valor: 'DELEGADA', texto: 'Delegada' },
  { valor: 'ADMIN', texto: 'Administrativo' },
];

// Mockup 05_modulo_02: Roles · /api/roles (el backend no tiene modificar: un rol se asigna o se quita)
@Component({
  selector: 'app-rolescomponent',
  imports: [Crudcomponent, Pestanascomponent],
  templateUrl: './rolescomponent.html',
  styleUrl: './rolescomponent.css',
})
export class Rolescomponent implements OnInit {
  private readonly rS = inject(Roleservice);
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_USUARIAS;
  readonly config = signal<ConfigCrud | null>(null);
  private usuarias: UsersListDTO[] = [];

  ngOnInit(): void {
    this.config.set({
      titulo: 'Roles',
      subtitulo: 'Qué puede hacer cada usuaria en RedBeca.',
      nuevoTexto: 'Asignar rol',
      nombre: 'rol',
      idCampo: 'id',
      puedeEditar: false,
      columnas: [
        { campo: 'usuaria', titulo: 'Usuaria', valor: (r) => apodoDe(this.usuarias, r.userId) },
        { campo: 'username', titulo: 'Usuario', valor: (r) => this.usuarias.find((u) => u.id === r.userId)?.username ?? '—' },
        { campo: 'rol', titulo: 'Rol', tipo: 'chip', valor: (r) => (r.rol === 'ADMIN' ? 'ADMINISTRATIVO' : r.rol),
          chip: (r) => (r.rol === 'ADMIN' ? 't-osc' : r.rol === 'DELEGADA' ? 't-rev' : 't-pro') },
      ],
      campos: [
        { campo: 'userId', label: 'Usuaria', tipo: 'select', requerido: true, completo: true, opciones: () => opcionesUsuarias(this.usuarias) },
        { campo: 'rol', label: 'Rol', tipo: 'select', requerido: true, completo: true, opciones: () => ROLES,
          ayuda: 'Solo puede haber una delegada a la vez. Lo normal es asignarla desde Periodos de delegada.' },
      ],
      filtros: [
        { texto: 'Por rol', opciones: () => ROLES, cumple: (r, v) => r.rol === v },
        { texto: 'Por usuaria', opciones: () => opcionesUsuarias(this.usuarias, false), cumple: (r, v) => String(r.userId) === String(v) },
      ],
      buscarEn: (r) => `${apodoDe(this.usuarias, r.userId)} ${r.rol}`,
      subtituloPanel: (r) => `Usuaria: ${apodoDe(this.usuarias, r.userId)}`,
      listar: () => forkJoin({ roles: this.rS.list(), usuarias: this.uS.list() }).pipe(
        map(({ roles, usuarias }) => {
          this.usuarias = usuarias;
          return roles.sort((a, b) => apodoDe(usuarias, a.userId).localeCompare(apodoDe(usuarias, b.userId)));
        })),
      guardar: (r) => {
        if (this.usuarias.find((u) => u.id === r.userId)?.enabled === false) {
          return throwError(() => ({ error: { message: 'Esa cuenta está de baja. Actívala antes de darle un rol.' } }));
        }
        return this.rS.insert({ id: null, rol: r.rol, userId: r.userId });
      },
      eliminar: (r) => {
        // Nadie se quita a sí misma el rol administrativo (se quedaría sin acceso)
        if (r.rol === 'ADMIN' && yoDe(this.usuarias)?.id === r.userId) {
          return throwError(() => ({ error: { message: 'No puedes quitarte tu propio rol administrativo.' } }));
        }
        return this.rS.delete(r.id);
      },
      textoEliminar: { titulo: '¿Quitar este rol?', detalle: 'La usuaria dejará de ver las opciones de ese rol la próxima vez que entre.', boton: 'Quitar rol' },
      mensajeGuardado: () => 'Rol asignado. Lo verá la próxima vez que entre.',
    });
  }
}
