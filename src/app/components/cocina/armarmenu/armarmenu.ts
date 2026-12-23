import { PlatoRepetidoDTO } from '../../../models/PlatoRepetidoDTO';
import { Component, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Pestanascomponent, PESTANAS_COCINA } from '../../pestanascomponent/pestanascomponent';
import { DatosMenu, Menudatos } from '../menu.datos';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Platosdelmenuservice } from '../../../services/platosdelmenuservice';
import { Atencionesservice } from '../../../services/atencionesservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Loginservice } from '../../../services/loginservice';
import { MenuSemanalDTO } from '../../../models/MenuSemanalDTO';
import { PlatoDelMenuDTO } from '../../../models/PlatoDelMenuDTO';
import { PlatoDTO } from '../../../models/PlatoDTO';
import { ESTADOS_MENU, GrupoRestriccion, agrupar, diaCorto, diaLargo, diasDeSemana, iconoProteina, lunesDe, pasoMenu, semanaTexto, sumarDias, textoMenu, usuariasTexto } from '../cocina-util';
import { hoyISO, textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

interface Dia { fecha: string; pm: PlatoDelMenuDTO | null; pendientes: GrupoRestriccion[]; atendidas: GrupoRestriccion[] }

// Mockup 03_delegada_02 y 03: Armar menú de la semana (solo almuerzo) y atender restricciones
@Component({
  selector: 'app-armarmenu',
  imports: [Mascotacomponent, RouterLink, FormsModule, MatIconModule, MatTooltipModule, MatDialogModule, Pestanascomponent],
  templateUrl: './armarmenu.html',
  styleUrl: './armarmenu.css',
})
export class Armarmenucomponent implements OnInit {
  private readonly datosS = inject(Menudatos);
  private readonly mS = inject(Menussemanalesservice);
  private readonly pmS = inject(Platosdelmenuservice);
  private readonly aS = inject(Atencionesservice);
  private readonly nS = inject(Notificacionesservice);
  private readonly dialog = inject(MatDialog);
  private readonly ui = inject(Ui);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
  readonly pestanas = PESTANAS_COCINA;
  readonly pasos = ESTADOS_MENU;
  readonly iconosPaso = ['edit', 'send', 'task_alt', 'campaign'];
  readonly hoy = hoyISO();
  readonly diaCorto = diaCorto;
  readonly diaLargo = diaLargo;
  readonly icono = iconoProteina;
  readonly nUsuarias = usuariasTexto;
  readonly textoMenu = textoMenu;
  @ViewChild('dlgPlato') dlgPlato!: TemplateRef<any>;
  @ViewChild('dlgAtender') dlgAtender!: TemplateRef<any>;

  cargando = signal(true);
  ocupado = signal(false);
  datos = signal<DatosMenu | null>(null);
  lunes = signal(sumarDias(lunesDe(), 7)); // por defecto, la semana que viene

  readonly domingo = computed(() => sumarDias(this.lunes(), 6));
  readonly semana = computed(() => semanaTexto(this.lunes(), this.domingo()));
  // El menú que toca esta semana (aunque se haya creado con otras fechas)
  readonly menu = computed(() => this.datos()?.menus.find((m) => m.fechaInicio <= this.domingo() && m.fechaFin >= this.lunes()) ?? null);
  readonly paso = computed(() => pasoMenu(this.menu()?.estado));
  readonly pasada = computed(() => this.domingo() < this.hoy);
  readonly editable = computed(() => !this.cargando() && !this.pasada() && (!this.menu() || this.menu()!.estado === 'BORRADOR'));
  readonly dias = computed<Dia[]>(() => {
    const d = this.datos(), m = this.menu();
    if (!d) return diasDeSemana(this.lunes()).map((fecha) => ({ fecha, pm: null, pendientes: [], atendidas: [] }));
    const ch = this.datosS.choques(d);
    return diasDeSemana(this.lunes()).map((fecha) => {
      const pm = m ? d.platosMenu.find((x) => x.idMenu === m.idMenuSemanal && x.fecha === fecha) ?? null : null;
      return { fecha, pm, pendientes: pm ? agrupar(ch.pendientes(pm)) : [], atendidas: pm ? agrupar(ch.atendidas(pm)) : [] };
    });
  });
  readonly faltan = computed(() => this.dias().filter((d) => !d.pm).length);
  readonly conPendientes = computed(() => this.dias().filter((d) => d.pendientes.length));
  readonly conAtendidas = computed(() => this.dias().filter((d) => d.atendidas.length));
  // Última observación si el administrativo lo devolvió
  readonly devuelto = computed(() => {
    const m = this.menu();
    if (!m || m.estado !== 'BORRADOR') return null;
    const l = (this.datos()?.aprobaciones ?? []).filter((a) => a.idMenuSemanal === m.idMenuSemanal).sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
    return l[0]?.estado === 'DEVUELTO' ? l[0] : null;
  });

  // Diálogo: elegir plato
  repetidos = signal<PlatoRepetidoDTO[]>([]);
  diaSel = signal<Dia | null>(null);
  textoPlato = signal('');
  errorDlg = signal<string | null>(null);
  // Solo platos activos que ya tienen receta vigente con ingredientes
  readonly platosListos = computed<{ p: PlatoDTO; choca: GrupoRestriccion[] }[]>(() => {
    const d = this.datos();
    if (!d) return [];
    const ch = this.datosS.choques(d);
    return d.platos.filter((p) => p.activo).flatMap((p) => {
      const v = d.versiones.find((x) => x.idPlato === p.idPlato && x.estado === 'VIGENTE');
      if (!v || !d.ingredientes.some((i) => i.idVersion === v.idVersion)) return [];
      return [{ p, choca: agrupar(ch.deVersion(v.idVersion)) }];
    }).sort((a, b) => a.p.nombre.localeCompare(b.p.nombre));
  });
  readonly platosVisibles = computed(() => {
    const t = this.textoPlato().trim().toLowerCase();
    return this.platosListos().filter((x) => !t || x.p.nombre.toLowerCase().includes(t) || x.p.tipoProteina.toLowerCase().includes(t));
  });
  readonly sinReceta = computed(() => (this.datos()?.platos.filter((p) => p.activo).length ?? 0) - this.platosListos().length);

  // Diálogo: atender restricción
  claveAt = '';
  alternativa = '';
  private ref: MatDialogRef<any> | null = null;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.datosS.cargar().subscribe({
      next: (d) => { this.datos.set(d); this.cargando.set(false); this.ocupado.set(false); this.verRepetidos(); },
      error: (e) => { this.cargando.set(false); this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo cargar el menú.')); },
    });
  }

  mover(n: number): void {
    this.lunes.set(sumarDias(this.lunes(), n * 7));
    this.verRepetidos();
  }

  // RF-56: platos de esta semana que ya se cocinaron en los últimos 30 días
  verRepetidos(): void {
    const m = this.menu();
    this.repetidos.set([]);
    if (!m?.idMenuSemanal) return;
    this.mS.repetidos(m.idMenuSemanal).subscribe({ next: (r) => this.repetidos.set(r), error: () => this.repetidos.set([]) });
  }

  // RF-54 a RF-58: la app arma la semana sola (catálogo, sin repetir, variedad y restricciones)
  generar(): void {
    const hay = !!this.menu();
    this.ui.confirmar({
      titulo: hay ? '¿Rehacer la propuesta de esta semana?' : '¿Armar la semana automáticamente?',
      detalle: (hay ? 'Se cambian los platos que ya elegiste. ' : '') + 'La app elige platos del catálogo sin repetir, variando la proteína y cuidando las restricciones. Después puedes cambiar lo que quieras.',
      boton: hay ? 'Sí, rehacer' : 'Sí, armarla',
    }).subscribe((si) => {
      if (!si) return;
      this.ocupado.set(true);
      this.mS.generar(this.lunes(), hay).pipe(
        // La propuesta vuelve a borrador para que la delegada la revise antes de enviarla
        switchMap((m) => (m.estado === 'PROPUESTO' ? this.mS.update({ ...m, estado: 'BORRADOR' }) : of(m))),
      ).subscribe({
        next: () => { this.ui.exito('Semana armada. Revísala y cambia lo que haga falta.'); this.cargar(); },
        error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo armar el menú.')); },
      });
    });
  }

  private yo() {
    const yo = yoDe(this.datos()?.usuarias ?? []);
    if (!yo) this.ui.error('No se encontró tu usuaria. Vuelve a iniciar sesión.');
    return yo;
  }

  // El mismo plato en otro día de la semana (para avisar que se repite)
  repetido(idPlato: number | null): string {
    const d = this.dias().find((x) => x.pm?.idPlato === idPlato && x.fecha !== this.diaSel()?.fecha);
    return d ? diaCorto(d.fecha) : '';
  }

  // ===== Poner / cambiar / quitar plato =====
  abrirDia(d: Dia): void {
    if (!this.editable() || this.ocupado()) return;
    const m = this.menu();
    if (m && (d.fecha < m.fechaInicio || d.fecha > m.fechaFin)) { this.ui.error('Ese día está fuera del menú de esta semana.'); return; }
    this.diaSel.set(d);
    this.textoPlato.set('');
    this.errorDlg.set(null);
    this.ref = this.dialog.open(this.dlgPlato, { width: '560px', maxWidth: '94vw', panelClass: 'dlg-rb' });
  }

  private asegurarMenu(idYo: number): Observable<MenuSemanalDTO> {
    const m = this.menu();
    if (m) return of(m);
    return this.mS.insert({ ...new MenuSemanalDTO(), fechaInicio: this.lunes(), fechaFin: this.domingo(), estado: 'BORRADOR', idGeneradoPor: idYo });
  }

  // Lo atendido era para el plato anterior: se borra antes de cambiarlo o quitarlo
  private borrarAtenciones(pm: PlatoDelMenuDTO): Observable<unknown> {
    const l = (this.datos()?.atenciones ?? []).filter((a) => a.idPlatoMenu === pm.idPlatoMenu);
    return l.length ? forkJoin(l.map((a) => this.aS.delete(a.idAtencion!))) : of(null);
  }

  ponerPlato(p: PlatoDTO): void {
    const d = this.diaSel(), yo = this.yo();
    if (!d || !yo || this.ocupado()) return;
    const actual = d.pm;
    if (actual?.idPlato === p.idPlato) { this.ref?.close(); return; }
    this.ocupado.set(true);
    const pet: Observable<PlatoDelMenuDTO> = actual
      ? this.borrarAtenciones(actual).pipe(switchMap(() => this.pmS.update({ ...actual, idPlato: p.idPlato, idVersion: null, cambiadoPorDelegada: true })))
      : this.asegurarMenu(yo.id).pipe(switchMap((m) => this.pmS.insert({ ...new PlatoDelMenuDTO(), fecha: d.fecha, idMenu: m.idMenuSemanal, idPlato: p.idPlato })));
    pet.subscribe({
      next: () => { this.ref?.close(); this.ui.exito(`${p.nombre} queda para el ${diaLargo(d.fecha)}.`); this.cargar(); },
      error: (e) => { this.errorDlg.set(textoError(e, 'No se pudo guardar el plato.')); this.cargar(); },
    });
  }

  quitarPlato(): void {
    const pm = this.diaSel()?.pm;
    if (!pm || this.ocupado()) return;
    this.ocupado.set(true);
    this.borrarAtenciones(pm).pipe(switchMap(() => this.pmS.delete(pm.idPlatoMenu!))).subscribe({
      next: () => { this.ref?.close(); this.ui.exito('Plato quitado.'); this.cargar(); },
      error: (e) => { this.errorDlg.set(textoError(e, 'No se pudo quitar el plato.')); this.cargar(); },
    });
  }

  // ===== Atender restricción =====
  abrirAtender(d: Dia, g: GrupoRestriccion): void {
    this.diaSel.set(d);
    this.claveAt = g.clave;
    this.alternativa = '';
    this.errorDlg.set(null);
    this.ref = this.dialog.open(this.dlgAtender, { width: '520px', maxWidth: '94vw', panelClass: 'dlg-rb' });
  }

  guardarAtencion(): void {
    const d = this.diaSel(), yo = this.yo();
    const pm = d?.pm;
    const g = d?.pendientes.find((x) => x.clave === this.claveAt);
    const texto = this.alternativa.trim();
    if (!pm || !yo || this.ocupado()) return;
    if (!g) { this.errorDlg.set('Elige la restricción.'); return; }
    if (!texto) { this.errorDlg.set('Escribe cómo se atiende.'); return; }
    if (texto.length > 300) { this.errorDlg.set('Máximo 300 caracteres.'); return; }
    this.ocupado.set(true);
    // En la base hay una restricción por usuaria: se guarda la misma alternativa para cada una
    forkJoin(g.ids.map((id) => this.aS.insert({ idAtencion: null, idPlatoMenu: pm.idPlatoMenu, idRestriccion: id, alternativa: texto, idRegistradoPor: yo.id, apodoRegistradoPor: null, fechaRegistro: null }))).subscribe({
      next: () => { this.ref?.close(); this.ui.exito(`${g.descripcion} atendida para ${usuariasTexto(g.usuarias.length)}.`); this.cargar(); },
      error: (e) => { this.errorDlg.set(textoError(e, 'No se pudo guardar la atención.')); this.cargar(); },
    });
  }

  private atencionesDe(d: Dia, g: GrupoRestriccion) {
    return (this.datos()?.atenciones ?? []).filter((a) => a.idPlatoMenu === d.pm?.idPlatoMenu && g.ids.includes(a.idRestriccion!));
  }

  alternativaDe(d: Dia, g: GrupoRestriccion): string {
    return this.atencionesDe(d, g)[0]?.alternativa ?? '';
  }

  quitarAtencion(d: Dia, g: GrupoRestriccion): void {
    const l = this.atencionesDe(d, g);
    this.ui.confirmar({ titulo: '¿Quitar esta atención?', detalle: `${g.descripcion} volverá a quedar pendiente el ${diaLargo(d.fecha)}.`, boton: 'Sí, quitar', peligro: true }).subscribe((si) => {
      if (!si || !l.length) return;
      forkJoin(l.map((a) => this.aS.delete(a.idAtencion!))).subscribe({
        next: () => { this.ui.exito('Atención quitada.'); this.cargar(); },
        error: (e) => { this.ui.error(textoError(e, 'No se pudo quitar.')); this.cargar(); },
      });
    });
  }

  // ===== Enviar a aprobación / volver a borrador =====
  enviar(): void {
    const m = this.menu();
    if (!m || this.faltan() === 7) { this.ui.error('Primero elige al menos un plato.'); return; }
    if (this.conPendientes().length) { this.ui.error('Antes de enviarlo, atiende las restricciones pendientes.'); return; }
    this.ui.confirmar({
      titulo: '¿Enviar el menú a aprobación?',
      detalle: (this.faltan() ? `Quedan ${this.faltan()} día(s) sin almuerzo. ` : '') + 'Mientras lo revisan no podrás cambiarlo.',
      boton: 'Sí, enviar',
    }).subscribe((si) => {
      if (!si) return;
      this.ocupado.set(true);
      this.mS.update({ ...m, estado: 'PROPUESTO' }).subscribe({
        next: () => {
          const admins = (this.datos()?.usuarias ?? []).filter((u) => u.enabled && (u.roles ?? []).includes('ADMIN')).map((u) => u.id);
          this.nS.avisarVarias(admins, 'MENU', `El menú ${this.semana()} está listo para tu aprobación.`, m.idMenuSemanal).subscribe();
          this.ui.exito('Menú enviado a aprobación.');
          this.cargar();
        },
        error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo enviar.')); },
      });
    });
  }

  volverABorrador(): void {
    const m = this.menu();
    if (!m) return;
    this.ocupado.set(true);
    this.mS.update({ ...m, estado: 'BORRADOR' }).subscribe({
      next: () => { this.ui.exito('El menú volvió a borrador: ya puedes cambiarlo.'); this.cargar(); },
      error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo cambiar.')); },
    });
  }
}
