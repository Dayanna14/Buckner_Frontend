import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin, map, tap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Crudcomponent, ConfigCrud } from '../../crudcomponent/crudcomponent';
import { Pestanascomponent, PESTANAS_DELEGADAS } from '../../pestanascomponent/pestanascomponent';
import { Periodoservice } from '../../../services/periodoservice';
import { Usersservice } from '../../../services/usersservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { ContarDTO } from '../../../models/ContarDTO';
import { apodoDe, opcionesUsuarias, yoDe } from '../../usuarioscomponent/usuarias-util';
import { ESTADOS_PERIODO, chipPeriodo, validarPeriodo } from '../periodos-reglas';

// Mockup 05_modulo_08: Periodos de delegada · /api/periodos-delegada
@Component({
  selector: 'app-periodoscrudcomponent',
  imports: [Crudcomponent, Pestanascomponent, MatIconModule],
  templateUrl: './periodoscrudcomponent.html',
  styleUrl: './periodoscrudcomponent.css',
})
export class Periodoscrudcomponent implements OnInit {
  private readonly pS = inject(Periodoservice);
  private readonly uS = inject(Usersservice);
  readonly pestanas = PESTANAS_DELEGADAS;
  readonly config = signal<ConfigCrud | null>(null);
  readonly conteo = signal<ContarDTO[]>([]);
  readonly maximo = computed(() => Math.max(1, ...this.conteo().map((x) => x.quantity)));
  private usuarias: UsersListDTO[] = [];
  private periodos: any[] = [];

  ngOnInit(): void {
    this.config.set({
      titulo: 'Periodos de delegada',
      subtitulo: 'Quién es delegada y por cuánto tiempo.',
      nuevoTexto: 'Nuevo periodo',
      nombre: 'periodo',
      idCampo: 'idPeriodo',
      columnas: [
        { campo: 'fechaInicio', titulo: 'Fecha de inicio', tipo: 'fecha' },
        { campo: 'fechaFin', titulo: 'Fecha de fin', tipo: 'fecha' },
        { campo: 'estado', titulo: 'Estado', tipo: 'chip', chip: (p) => chipPeriodo(p.estado) },
        { campo: 'motivoCambio', titulo: 'Motivo del cambio' },
        { campo: 'usuaria', titulo: 'Usuaria', valor: (p) => apodoDe(this.usuarias, p.idUsuario) },
      ],
      campos: [
        { campo: 'fechaInicio', label: 'Fecha de inicio', tipo: 'fecha', requerido: true },
        { campo: 'fechaFin', label: 'Fecha de fin', tipo: 'fecha', requerido: true },
        { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => ESTADOS_PERIODO, porDefecto: () => 'PROGRAMADA',
          ayuda: 'PROGRAMADA empieza sola el día de inicio.' },
        { campo: 'motivoCambio', label: 'Motivo del cambio', tipo: 'area', max: 200, ayuda: 'Obligatorio si termina antes (ANTICIPADA).' },
        { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(this.usuarias) },
        { campo: 'fechaFinEfectiva', label: 'Fin efectivo', tipo: 'fecha' },
      ],
      filtros: [
        { texto: 'Por estado', opciones: () => ESTADOS_PERIODO, cumple: (p, v) => p.estado === v },
        { texto: 'Por usuaria', opciones: () => opcionesUsuarias(this.usuarias, false), cumple: (p, v) => String(p.idUsuario) === String(v) },
      ],
      buscarEn: (p) => `${apodoDe(this.usuarias, p.idUsuario)} ${p.estado} ${p.motivoCambio ?? ''}`,
      subtituloPanel: (p) => `Fecha de inicio: ${p.fechaInicio?.split('-').reverse().join('/')}`,
      listar: () => forkJoin({ lista: this.pS.list(), usuarias: this.uS.list() }).pipe(
        map(({ lista, usuarias }) => {
          this.usuarias = usuarias;
          this.periodos = lista;
          return lista.sort((a, b) => (b.fechaInicio ?? '').localeCompare(a.fechaInicio ?? ''));
        }),
        tap(() => this.cargarConteo())),
      guardar: (p, esNuevo) => this.pS.guardarConRol({ ...p, idRegistradoPor: p.idRegistradoPor ?? yoDe(this.usuarias)?.id ?? null }, esNuevo),
      eliminar: (p) => this.pS.delete(p.idPeriodo),
      validar: (p) => validarPeriodo(p, this.periodos, this.usuarias),
      mensajeGuardado: (esNuevo, g) => g?.aviso ?? (esNuevo ? 'Periodo registrado.' : 'Periodo actualizado.'),
    });
  }

  private cargarConteo(): void {
    this.pS.contarPorUsuaria().subscribe({ next: (c) => this.conteo.set([...c].sort((a, b) => b.quantity - a.quantity)), error: () => this.conteo.set([]) });
  }

  // Descarga el conteo como CSV (se abre en Excel)
  exportar(): void {
    const filas = [['Delegada', 'Periodos'], ...this.conteo().map((x) => [x.name, String(x.quantity)])];
    const csv = '﻿' + filas.map((f) => f.map((v) => `"${v.replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'periodos-por-delegada.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
