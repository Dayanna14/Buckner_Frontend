import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { Crudcomponent, ConfigCrud } from '../../../shared/crud/crud';
import { Pestanascomponent, PESTANAS_INDUCCION } from '../../../shared/pestanas/pestanas';
import { Seguimientoservice } from '../../../services/seguimientoservice';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { PASOS_INDUCCION, hoyISO, opcionesUsuarias, yoDe } from '../../../shared/usuarias-util';

// Mockup 05_modulo_05: Seguimiento de inducción · /api/seguimientos-induccion
@Component({
  selector: 'app-seguimientoscrudcomponent',
  imports: [Crudcomponent, Pestanascomponent],
  templateUrl: './seguimientoscrudcomponent.html',
})
export class Seguimientoscrudcomponent implements OnInit {
  private readonly sS = inject(Seguimientoservice);
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_INDUCCION;
  readonly config = signal<ConfigCrud | null>(null);
  private usuarias: UsersListDTO[] = [];

  ngOnInit(): void {
    this.config.set({
      titulo: 'Seguimiento de inducción',
      subtitulo: 'Actividades de inducción de las nuevas usuarias.',
      nuevoTexto: 'Nuevo seguimiento',
      nombre: 'seguimiento',
      idCampo: 'idSeguimiento',
      columnas: [
        { campo: 'apodoUsuario', titulo: 'Usuaria' },
        { campo: 'fecha', titulo: 'Fecha', tipo: 'fecha' },
        { campo: 'actividad', titulo: 'Actividad' },
        { campo: 'observacion', titulo: 'Observación' },
        { campo: 'apodoRegistradoPor', titulo: 'Registrado por' },
      ],
      campos: [
        { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(this.usuarias) },
        { campo: 'fecha', label: 'Fecha', tipo: 'fecha', requerido: true, porDefecto: hoyISO },
        { campo: 'actividad', label: 'Actividad', tipo: 'texto', requerido: true, max: 150, completo: true, sugerencias: PASOS_INDUCCION,
          ayuda: 'Elige una de las 4 actividades de inducción o escribe otra.' },
        { campo: 'observacion', label: 'Observación', tipo: 'area', max: 300 },
      ],
      filtros: [
        { texto: 'Por usuaria', opciones: () => opcionesUsuarias(this.usuarias, false), cumple: (s, v) => String(s.idUsuario) === String(v) },
      ],
      buscarEn: (s) => `${s.apodoUsuario} ${s.actividad} ${s.observacion ?? ''}`,
      subtituloPanel: (s) => `Usuaria: ${s.apodoUsuario}`,
      listar: () => forkJoin({ lista: this.sS.list(), usuarias: this.uS.list() }).pipe(
        map(({ lista, usuarias }) => {
          this.usuarias = usuarias;
          return lista.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
        })),
      guardar: (s, esNuevo) => {
        const obj = { ...s, idRegistradoPor: esNuevo ? (yoDe(this.usuarias)?.id ?? null) : s.idRegistradoPor };
        return esNuevo ? this.sS.insert({ ...obj, idSeguimiento: null }) : this.sS.update(obj);
      },
      eliminar: (s) => this.sS.delete(s.idSeguimiento),
      validar: (s) => {
        if (s.fecha > hoyISO()) return 'La fecha no puede ser futura: registra lo que ya pasó.';
        const u = this.usuarias.find((x) => x.id === s.idUsuario);
        if (u?.fechaIngreso && s.fecha < u.fechaIngreso) return `La fecha no puede ser anterior al ingreso de ${u.apodo}.`;
        return null;
      },
      mensajeGuardado: (esNuevo) => (esNuevo ? 'Seguimiento registrado.' : 'Seguimiento actualizado.'),
    });
  }
}
