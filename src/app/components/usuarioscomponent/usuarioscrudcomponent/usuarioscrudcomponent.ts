import { Component, OnInit, inject, signal } from '@angular/core';
import { map } from 'rxjs';
import { Crudcomponent, ConfigCrud } from '../../../shared/crud/crud';
import { Pestanascomponent, PESTANAS_USUARIAS } from '../../../shared/pestanas/pestanas';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { generarTemporal, hoyISO } from '../../../shared/usuarias-util';

// Mockup 05_modulo_01: Usuarias (CRUD) · /api/users
@Component({
  selector: 'app-usuarioscrudcomponent',
  imports: [Crudcomponent, Pestanascomponent],
  templateUrl: './usuarioscrudcomponent.html',
})
export class Usuarioscrudcomponent implements OnInit {
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_USUARIAS;
  readonly config = signal<ConfigCrud | null>(null);

  ngOnInit(): void {
    this.config.set({
      titulo: 'Usuarias',
      subtitulo: 'Cuentas, datos de ingreso, egreso e inducción.',
      nuevoTexto: 'Nueva usuaria',
      nombre: 'usuaria',
      idCampo: 'id',
      columnas: [
        { campo: 'username', titulo: 'Usuario' },
        { campo: 'apodo', titulo: 'Nombre visible' },
        { campo: 'email', titulo: 'Correo' },
        { campo: 'fechaIngreso', titulo: 'Fecha de ingreso', tipo: 'fecha' },
        { campo: 'fechaEgreso', titulo: 'Fecha de egreso', tipo: 'fecha' },
        { campo: 'enabled', titulo: 'Cuenta', tipo: 'chip', valor: (u) => (u.enabled ? 'ACTIVA' : 'DE BAJA'), chip: (u) => (u.enabled ? 't-ok' : 't-mal') },
      ],
      campos: [
        { campo: 'username', label: 'Usuario', tipo: 'texto', requerido: true, min: 3, max: 50, patron: /^[A-Za-z0-9._-]+$/, mensajePatron: 'Solo letras, números, punto, guion y guion bajo (sin espacios).' },
        { campo: 'password', label: 'Contraseña temporal', tipo: 'clave', requerido: true, min: 8, max: 72, generar: generarTemporal, porDefecto: generarTemporal,
          ayuda: 'Entrégasela en persona: al entrar, tendrá que cambiarla por una propia.' },
        { campo: 'apodo', label: 'Nombre visible', tipo: 'texto', requerido: true, max: 30 },
        { campo: 'email', label: 'Correo', tipo: 'correo', requerido: true, max: 120 },
        { campo: 'fechaIngreso', label: 'Fecha de ingreso', tipo: 'fecha', requerido: true, porDefecto: hoyISO },
        { campo: 'fechaEgreso', label: 'Fecha de egreso', tipo: 'fecha' },
        { campo: 'fechaInduccion', label: 'Fecha de inducción', tipo: 'fecha' },
        { campo: 'induccionCompleta', label: 'Inducción completa', tipo: 'si-no', porDefecto: () => false },
      ],
      filtros: [
        { texto: 'Activas', opciones: () => [{ valor: 'si', texto: 'Activas' }, { valor: 'no', texto: 'De baja' }], cumple: (u, v) => (v === 'si') === !!u.enabled },
        { texto: 'Inducción pendiente', opciones: () => [{ valor: 'no', texto: 'Inducción pendiente' }, { valor: 'si', texto: 'Inducción completa' }], cumple: (u, v) => (v === 'si') === !!u.induccionCompleta },
      ],
      buscarEn: (u) => `${u.username} ${u.apodo} ${u.email}`,
      subtituloPanel: (u) => `Usuario: ${u.username}`,
      listar: () => this.uS.list().pipe(map((l) => [...l].sort((a, b) => (a.apodo ?? '').localeCompare(b.apodo ?? '')))),
      // Nueva: se registra y se activa con la temporal. Editar: el PUT del backend siempre pide contraseña,
      // por eso al guardar cambios se pone una temporal nueva (la usuaria la cambia al entrar).
      guardar: (u, esNuevo) => (esNuevo ? this.uS.crearPorAdmin(u, u.password) : this.uS.update(u)),
      eliminar: (u: UsersListDTO) => this.uS.darDeBaja(u.id),
      textoEliminar: {
        titulo: '¿Dar de baja a esta usuaria?',
        detalle: 'No se borra: queda desactivada, se guarda su fecha de egreso y no podrá entrar. Puedes activarla otra vez desde Resumen.',
        boton: 'Dar de baja',
      },
      validar: (u) => {
        if (u.fechaIngreso > hoyISO()) return 'La fecha de ingreso no puede ser futura.';
        if (u.fechaEgreso && u.fechaEgreso < u.fechaIngreso) return 'La fecha de egreso no puede ser anterior a la de ingreso.';
        if (u.fechaInduccion && u.fechaInduccion < u.fechaIngreso) return 'La fecha de inducción no puede ser anterior a la de ingreso.';
        if (u.induccionCompleta && !u.fechaInduccion) return 'Si la inducción está completa, pon la fecha de inducción.';
        return null;
      },
      mensajeGuardado: (esNuevo, u) => (esNuevo
        ? `Cuenta de ${u?.apodo ?? 'la usuaria'} creada y activa. Pásale su contraseña temporal.`
        : `Cambios guardados. ${u?.apodo ?? 'La usuaria'} entrará con la contraseña temporal.`),
      nota: 'Al editar una cuenta se le pone una contraseña temporal nueva: el sistema siempre la pide para guardar.',
    });
  }
}
