import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, switchMap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Pestanascomponent, PESTANAS_COCINA } from '../../pestanascomponent/pestanascomponent';
import { DatosMenu, Menudatos } from '../menu.datos';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Aprobacionesmenuservice } from '../../../services/aprobacionesmenuservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { MenuSemanalDTO } from '../../../models/MenuSemanalDTO';
import { AprobacionMenuDTO } from '../../../models/AprobacionMenuDTO';
import { agrupar, diaCorto, diaMes, diasDeSemana, lunesDe, pasoMenu, semanaTexto, textoMenu } from '../cocina-util';
import { ahoraLocal, deISO } from '../../limpieza/limpieza-util';
import { textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';

// Mockup 04_admin_04: Aprobar menú (el administrativo aprueba, publica o devuelve)
@Component({
  selector: 'app-aprobarmenu',
  imports: [FormsModule, MatIconModule, Pestanascomponent],
  templateUrl: './aprobarmenu.html',
  styleUrl: './aprobarmenu.css',
})
export class Aprobarmenucomponent implements OnInit {
  private readonly datosS = inject(Menudatos);
  private readonly mS = inject(Menussemanalesservice);
  private readonly apS = inject(Aprobacionesmenuservice);
  private readonly nS = inject(Notificacionesservice);
  private readonly ui = inject(Ui);
  readonly pestanas = PESTANAS_COCINA;
  readonly diaCorto = diaCorto;
  readonly diaMes = diaMes;
  readonly textoMenu = textoMenu;
  readonly pasos = ['Borrador', 'Enviado', 'Aprobado'];
  readonly iconosPaso = ['edit', 'send', 'task_alt'];

  cargando = signal(true);
  ocupado = signal(false);
  datos = signal<DatosMenu | null>(null);
  idSel = signal<number | null>(null);
  observacion = '';
  error = signal<string | null>(null);

  // Primero los enviados; también los aprobados que aún no se publican
  readonly porDecidir = computed(() => (this.datos()?.menus ?? []).filter((m) => m.estado === 'PROPUESTO' || m.estado === 'APROBADO')
    .sort((a, b) => b.estado.localeCompare(a.estado) || a.fechaInicio.localeCompare(b.fechaInicio)));
  readonly menu = computed(() => this.porDecidir().find((m) => m.idMenuSemanal === this.idSel()) ?? this.porDecidir()[0] ?? null);
  readonly paso = computed(() => pasoMenu(this.menu()?.estado));
  readonly dias = computed(() => {
    const d = this.datos(), m = this.menu();
    if (!d || !m) return [];
    const ch = this.datosS.choques(d);
    return diasDeSemana(lunesDe(deISO(m.fechaInicio))).map((fecha) => {
      const pm = d.platosMenu.find((x) => x.idMenu === m.idMenuSemanal && x.fecha === fecha) ?? null;
      return { fecha, pm, pendientes: pm ? agrupar(ch.pendientes(pm)) : [], atendidas: pm ? agrupar(ch.atendidas(pm)) : [] };
    });
  });
  readonly faltan = computed(() => this.dias().filter((d) => !d.pm).length);
  readonly pendientes = computed(() => this.dias().reduce((s, d) => s + d.pendientes.length, 0));
  readonly atenciones = computed(() => this.dias().flatMap((d) => d.atendidas.map((g) => ({
    dia: d.fecha, plato: d.pm!.nombrePlato, descripcion: g.descripcion,
    alternativa: this.datos()!.atenciones.find((a) => a.idPlatoMenu === d.pm!.idPlatoMenu && g.ids.includes(a.idRestriccion!))?.alternativa ?? '',
  }))));
  readonly historial = computed(() => [...(this.datos()?.aprobaciones ?? [])].sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')).slice(0, 6)
    .map((a) => ({ a, m: this.datos()!.menus.find((x) => x.idMenuSemanal === a.idMenuSemanal) ?? null })));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.datosS.cargar().subscribe({
      next: (d) => { this.datos.set(d); this.cargando.set(false); this.ocupado.set(false); },
      error: (e) => { this.cargando.set(false); this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los menús.')); },
    });
  }

  semana(m: MenuSemanalDTO): string {
    return semanaTexto(m.fechaInicio, m.fechaFin);
  }

  elegir(m: MenuSemanalDTO): void {
    this.idSel.set(m.idMenuSemanal);
    this.observacion = '';
    this.error.set(null);
  }

  // Devuelve mi id si todo está bien, o null (y muestra el error)
  private validar(devolver: boolean): number | null {
    const o = this.observacion.trim();
    let e: string | null = null;
    if (devolver && !o) e = 'Escribe qué debe corregir la delegada.';
    else if (o.length > 300) e = 'Máximo 300 caracteres.';
    else if (!devolver && this.faltan() === 7) e = 'El menú no tiene platos.';
    else if (!devolver && this.pendientes()) e = 'Hay restricciones sin atender. Devuélvelo para que la delegada las resuelva.';
    this.error.set(e);
    if (e) return null;
    const yo = yoDe(this.datos()?.usuarias ?? []);
    if (!yo) this.ui.error('No se encontró tu usuaria. Vuelve a iniciar sesión.');
    return yo?.id ?? null;
  }

  private decidir(m: MenuSemanalDTO, estado: string, idYo: number): Observable<AprobacionMenuDTO> {
    return this.apS.insert({ idAprobacion: null, idMenuSemanal: m.idMenuSemanal, idRegistradoPor: idYo, apodoRegistradoPor: null, fecha: ahoraLocal(), estado, observacion: this.observacion.trim() || null });
  }

  private publicar(m: MenuSemanalDTO): Observable<MenuSemanalDTO> {
    return this.mS.update({ ...m, estado: 'PUBLICADO', fechaPublicacion: ahoraLocal(), publicadoAutomatico: false });
  }

  aprobar(publicar: boolean): void {
    const m = this.menu();
    if (!m || this.ocupado()) return;
    const yo = this.validar(false);
    if (!yo) return;
    this.ui.confirmar({
      titulo: publicar ? '¿Publicar el menú?' : '¿Aprobar el menú?',
      detalle: (this.faltan() ? `Tiene ${this.faltan()} día(s) sin almuerzo. ` : '') + (publicar ? 'Todas lo verán desde ahora y ya no se podrá cambiar.' : 'Se publicará solo 2 días antes de que empiece la semana.'),
      boton: publicar ? 'Sí, publicar' : 'Sí, aprobar',
    }).subscribe((si) => {
      if (!si) return;
      this.ocupado.set(true);
      // Si ya estaba aprobado, solo falta publicarlo
      const pet: Observable<unknown> = m.estado === 'APROBADO' ? this.publicar(m)
        : publicar ? this.decidir(m, 'APROBADO', yo).pipe(switchMap(() => this.publicar(m)))
        : this.decidir(m, 'APROBADO', yo);
      pet.subscribe({
        next: () => {
          if (publicar) {
            const todas = (this.datos()?.usuarias ?? []).filter((u) => u.enabled && u.id !== yo).map((u) => u.id);
            this.nS.avisarVarias(todas, 'MENU', `Ya está publicado el menú ${this.semana(m)}.`, m.idMenuSemanal).subscribe();
          } else {
            this.nS.avisar(m.idGeneradoPor, 'MENU', `Se aprobó tu menú ${this.semana(m)}.`, m.idMenuSemanal).subscribe();
          }
          this.terminar(publicar ? 'Menú publicado. La lista de compras se armó sola.' : 'Menú aprobado. La lista de compras se armó sola.');
        },
        error: (e) => { this.ui.error(textoError(e, 'No se pudo guardar la decisión.')); this.cargar(); },
      });
    });
  }

  devolver(): void {
    const m = this.menu();
    if (!m || this.ocupado()) return;
    const yo = this.validar(true);
    if (!yo) return;
    const obs = this.observacion.trim();
    this.ocupado.set(true);
    this.decidir(m, 'DEVUELTO', yo).subscribe({
      next: () => {
        this.nS.avisar(m.idGeneradoPor, 'MENU', `Te devolvieron el menú ${this.semana(m)}: ${obs}`, m.idMenuSemanal).subscribe();
        this.terminar('Menú devuelto a la delegada.');
      },
      error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo devolver.')); },
    });
  }

  private terminar(msg: string): void {
    this.ui.exito(msg);
    this.observacion = '';
    this.idSel.set(null);
    window.dispatchEvent(new Event('rb-contar')); // actualiza el numerito del menú lateral
    this.cargar();
  }
}
