import { Component, OnInit, inject, signal } from '@angular/core';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Crudcomponent, ConfigCrud } from '../../crudcomponent/crudcomponent';
import { Pestanascomponent, PESTANAS_INDUCCION } from '../../pestanascomponent/pestanascomponent';
import { Egresoservice } from '../../../services/egresoservice';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { hoyISO, opcionesUsuarias, yoDe } from '../../usuarioscomponent/usuarias-util';
import { ESTADOS_EGRESO, chipEgreso } from '../egresos-util';

// Mockup 05_modulo_06: Egresos · /api/egresos
@Component({
  selector: 'app-egresoscrudcomponent',
  imports: [Crudcomponent, Pestanascomponent],
  templateUrl: './egresoscrudcomponent.html',
  styleUrl: './egresoscrudcomponent.css',
})
export class Egresoscrudcomponent implements OnInit {
  private readonly eS = inject(Egresoservice);
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_INDUCCION;
  readonly config = signal<ConfigCrud | null>(null);
  private usuarias: UsersListDTO[] = [];
  private egresos: any[] = [];

  ngOnInit(): void {
    this.config.set({
      titulo: 'Egresos',
      subtitulo: 'Salidas de la residencia: programado, confirmado y ejecutado.',
      nuevoTexto: 'Programar egreso',
      nombre: 'egreso',
      idCampo: 'idEgreso',
      columnas: [
        { campo: 'apodoUsuario', titulo: 'Usuaria' },
        { campo: 'fechaProgramada', titulo: 'Fecha programada', tipo: 'fecha' },
        { campo: 'fechaEfectiva', titulo: 'Fecha efectiva', tipo: 'fecha' },
        { campo: 'estado', titulo: 'Estado', tipo: 'chip', chip: (e) => chipEgreso(e.estado) },
        { campo: 'observacion', titulo: 'Observación' },
      ],
      campos: [
        { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(this.usuarias, false) },
        { campo: 'fechaProgramada', label: 'Fecha programada', tipo: 'fecha', requerido: true },
        { campo: 'fechaEfectiva', label: 'Fecha efectiva', tipo: 'fecha', ayuda: 'El día en que realmente salió.' },
        { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => ESTADOS_EGRESO, porDefecto: () => 'PROGRAMADO' },
        { campo: 'observacion', label: 'Observación', tipo: 'area', max: 300, ayuda: 'Ej.: Terminó sus estudios.' },
      ],
      filtros: [
        { texto: 'Por estado', opciones: () => ESTADOS_EGRESO, cumple: (e, v) => e.estado === v },
        { texto: 'Por usuaria', opciones: () => opcionesUsuarias(this.usuarias, false), cumple: (e, v) => String(e.idUsuario) === String(v) },
      ],
      buscarEn: (e) => `${e.apodoUsuario} ${e.estado} ${e.observacion ?? ''}`,
      subtituloPanel: (e) => `Usuaria: ${e.apodoUsuario}`,
      listar: () => forkJoin({ lista: this.eS.list(), usuarias: this.uS.list() }).pipe(
        map(({ lista, usuarias }) => {
          this.usuarias = usuarias;
          this.egresos = lista;
          return lista.sort((a, b) => (b.fechaProgramada ?? '').localeCompare(a.fechaProgramada ?? ''));
        })),
      // Al EJECUTAR el egreso, la usuaria se da de baja (deja de entrar y de recibir turnos)
      guardar: (e, esNuevo) => {
        const obj = { ...e, idRegistradoPor: e.idRegistradoPor ?? yoDe(this.usuarias)?.id ?? null };
        const guardar = esNuevo ? this.eS.insert({ ...obj, idEgreso: null }) : this.eS.update(obj);
        return guardar.pipe(switchMap((g) => {
          const u = this.usuarias.find((x) => x.id === g.idUsuario);
          if (g.estado !== 'EJECUTADO' || !u?.enabled) return of(g);
          return this.uS.darDeBaja(u.id).pipe(map(() => ({ ...g, baja: true })),
            catchError(() => of({ ...g, aviso: 'El egreso se guardó, pero no se pudo dar de baja la cuenta. Hazlo desde Usuarias.' })));
        }));
      },
      eliminar: (e) => this.eS.delete(e.idEgreso),
      validar: (e) => {
        const u = this.usuarias.find((x) => x.id === e.idUsuario);
        if (u?.fechaIngreso && e.fechaProgramada < u.fechaIngreso) return `La fecha de egreso no puede ser anterior al ingreso de ${u.apodo}.`;
        if (e.fechaEfectiva && u?.fechaIngreso && e.fechaEfectiva < u.fechaIngreso) return 'La fecha efectiva no puede ser anterior a la de ingreso.';
        if (e.estado === 'EJECUTADO' && !e.fechaEfectiva) return 'Para marcarlo EJECUTADO pon la fecha efectiva (el día en que salió).';
        if (e.estado === 'EJECUTADO' && e.fechaEfectiva > hoyISO()) return 'No puede estar EJECUTADO con una fecha futura.';
        if (e.estado !== 'EJECUTADO' && this.egresos.some((x) => x.idEgreso !== e.idEgreso && x.idUsuario === e.idUsuario && x.estado !== 'EJECUTADO')) {
          return 'Esa usuaria ya tiene un egreso pendiente. Edita ese en lugar de crear otro.';
        }
        return null;
      },
      mensajeGuardado: (esNuevo, g) => g?.aviso ?? (g?.baja ? 'Egreso ejecutado: la cuenta quedó de baja.' : esNuevo ? 'Egreso programado.' : 'Egreso actualizado.'),
      nota: 'Al ejecutar el egreso, la usuaria deja de recibir turnos y su cuenta queda de baja.',
    });
  }
}
