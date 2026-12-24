import { Component, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Usersservice } from '../../../services/usersservice';
import { Roleservice } from '../../../services/roleservice';
import { Cargoservice } from '../../../services/cargoservice';
import { Restriccionservice } from '../../../services/restriccionservice';
import { Participacionservice } from '../../../services/participacionservice';
import { Seguimientoservice } from '../../../services/seguimientoservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { CargoInstitucionalDTO } from '../../../models/CargoInstitucionalDTO';
import { RestriccionAlimentariaDTO } from '../../../models/RestriccionAlimentariaDTO';
import { ParticipacionActividadDTO } from '../../../models/ParticipacionActividadDTO';
import { SeguimientoInduccionDTO } from '../../../models/SeguimientoInduccionDTO';
import {
  ACTIVIDADES, NOMBRE_ACTIVIDAD, PASOS_INDUCCION, enmascararCorreo, fechaCorta, generarTemporal, hoyISO, textoError, yoDe,
} from '../usuarias-util';
import { Cumpleanoseditorcomponent } from '../../cumpleanoscomponent/cumpleanoseditorcomponent/cumpleanoseditorcomponent';
import { CARGOS_SUGERIDOS } from '../usuarias-util';

// Mockup 04_admin_08: Ficha de usuaria (todo lo de una usuaria en una sola pantalla)
@Component({
  selector: 'app-fichacomponent',
  imports: [Cumpleanoseditorcomponent, RouterLink, ReactiveFormsModule, MatIconModule, MatTooltipModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './fichacomponent.html',
  styleUrl: './fichacomponent.css',
})
export class Fichacomponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly uS = inject(Usersservice);
  private readonly rS = inject(Roleservice);
  private readonly cS = inject(Cargoservice);
  private readonly reS = inject(Restriccionservice);
  private readonly pS = inject(Participacionservice);
  private readonly sS = inject(Seguimientoservice);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  @ViewChild('dlgRol') dlgRol!: TemplateRef<any>;
  @ViewChild('dlgCargo') dlgCargo!: TemplateRef<any>;
  @ViewChild('dlgRestriccion') dlgRestriccion!: TemplateRef<any>;
  @ViewChild('dlgClave') dlgClave!: TemplateRef<any>;
  @ViewChild('dlgConfirmar') dlgConfirmar!: TemplateRef<any>;

  readonly fechaCorta = fechaCorta;
  readonly enmascarar = enmascararCorreo;
  readonly nombreActividad = NOMBRE_ACTIVIDAD;
  readonly pasos = PASOS_INDUCCION.length;

  id = 0;
  cargando = signal(true);
  noExiste = signal(false);
  u = signal<UsersListDTO | null>(null);
  todas: UsersListDTO[] = [];
  roles = signal<RoleListDTO[]>([]);
  cargos = signal<CargoInstitucionalDTO[]>([]);
  restricciones = signal<RestriccionAlimentariaDTO[]>([]);
  actividades = signal<ParticipacionActividadDTO[]>([]);
  seguimientos = signal<SeguimientoInduccionDTO[]>([]);
  ocupado = signal<string | null>(null); // qué interruptor se está guardando

  readonly cargosSugeridos = CARGOS_SUGERIDOS;
  readonly rolesQueFaltan = computed(() => ['USUARIA', 'DELEGADA', 'ADMIN'].filter((r) => !this.roles().some((x) => x.rol === r)));
  readonly avanceInduccion = computed(() => Math.min(this.pasos, this.seguimientos().length));

  // Formularios de las ventanas
  rolCtrl = new FormControl<string | null>(null, Validators.required);
  cargoForm = new FormGroup({
    nombreCargo: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(40)] }),
    fechaInicio: new FormControl(hoyISO(), { nonNullable: true, validators: Validators.required }),
    fechaFin: new FormControl<string | null>(null),
  });
  restriccionForm = new FormGroup({
    descripcion: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    observaciones: new FormControl('', { nonNullable: true, validators: Validators.maxLength(250) }),
  });
  claveCtrl = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8), Validators.maxLength(72)] });
  errorDlg = signal<string | null>(null);

  ngOnInit(): void {
    // Si se pasa de una ficha a otra sin salir de la pantalla, se vuelve a cargar con la nueva usuaria
    this.route.paramMap.subscribe((p) => {
      this.id = Number(p.get('id'));
      this.cargar();
    });
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      todas: this.uS.list(),
      roles: this.rS.listarPorUsuario(this.id).pipe(catchError(() => of([]))),
      cargos: this.cS.listarPorUsuario(this.id).pipe(catchError(() => of([]))),
      restricciones: this.reS.listarPorUsuario(this.id).pipe(catchError(() => of([]))),
      actividades: this.pS.listarPorUsuario(this.id).pipe(catchError(() => of([]))),
      seguimientos: this.sS.listarPorUsuario(this.id).pipe(catchError(() => of([]))),
    }).subscribe({
      next: (r) => {
        this.todas = r.todas;
        const u = r.todas.find((x) => x.id === this.id) ?? null;
        this.u.set(u);
        this.noExiste.set(!u);
        this.roles.set(r.roles);
        this.cargos.set([...r.cargos].sort((a, b) => (b.fechaInicio ?? '').localeCompare(a.fechaInicio ?? '')));
        this.restricciones.set(r.restricciones);
        this.actividades.set(r.actividades);
        this.seguimientos.set([...r.seguimientos].sort((a, b) => (a.fecha ?? '').localeCompare(b.fecha ?? '')));
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.avisar(textoError(err, 'No se pudo cargar la ficha.'), 'error');
      },
    });
  }

  iniciales(nombre: string): string {
    return (nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';
  }

  diasEgreso(f: string): number {
    return Math.round((new Date(f.substring(0, 10) + 'T00:00:00').getTime() - new Date(hoyISO() + 'T00:00:00').getTime()) / 864e5);
  }

  fechaLarga(v: string | null | undefined): string {
    if (!v) return '—';
    const [a, m, d] = v.substring(0, 10).split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  cargoVigente(c: CargoInstitucionalDTO): boolean {
    const hoy = hoyISO();
    return c.fechaInicio <= hoy && (!c.fechaFin || c.fechaFin >= hoy);
  }

  // ===== Actividades: prender o apagar =====
  actividad(tipo: string): ParticipacionActividadDTO | undefined {
    return this.actividades().find((a) => a.tipoActividad === tipo);
  }

  readonly tipos = ACTIVIDADES;

  cambiarActividad(tipo: string): void {
    const u = this.u();
    if (!u || this.ocupado()) return;
    const actual = this.actividad(tipo);
    this.ocupado.set(tipo);
    const peticion = actual
      ? this.pS.update({ ...actual, activa: !actual.activa })
      : this.pS.insert({ idParticipacion: null as any, tipoActividad: tipo, activa: true, idUsuario: u.id });
    peticion.subscribe({
      next: (g) => {
        this.actividades.update((l) => (actual ? l.map((a) => (a.idParticipacion === actual.idParticipacion ? g : a)) : [...l, g]));
        this.ocupado.set(null);
        this.avisar(`${NOMBRE_ACTIVIDAD[tipo]}: ${g.activa ? 'participa' : 'ya no participa'}.`, 'exito');
      },
      error: (err) => {
        this.ocupado.set(null);
        this.avisar(textoError(err, 'No se pudo cambiar la actividad.'), 'error');
      },
    });
  }

  // ===== Roles =====
  agregarRol(): void {
    if (!this.u()?.enabled) {
      this.avisar('La cuenta está de baja. Actívala antes de darle un rol.', 'error');
      return;
    }
    this.rolCtrl.reset(this.rolesQueFaltan()[0] ?? null);
    this.abrir(this.dlgRol, () => {
      if (this.rolCtrl.invalid) return false;
      this.rS.insert({ id: null, rol: this.rolCtrl.value!, userId: this.id }).subscribe({
        next: (r) => { this.roles.update((l) => [...l, r]); this.cerrarDlg(); this.avisar('Rol asignado.', 'exito'); },
        error: (err) => this.errorDlg.set(textoError(err, 'No se pudo asignar el rol.')),
      });
      return true;
    });
  }

  quitarRol(r: RoleListDTO): void {
    if (r.rol === 'ADMIN' && yoDe(this.todas)?.id === this.id) {
      this.avisar('No puedes quitarte tu propio rol administrativo.', 'error');
      return;
    }
    this.confirmar('¿Quitar este rol?', `${this.u()?.apodo} dejará de ser ${r.rol === 'ADMIN' ? 'administradora' : r.rol.toLowerCase()}.`, 'Sí, quitar', () =>
      this.rS.delete(r.id).subscribe({
        next: () => { this.roles.update((l) => l.filter((x) => x.id !== r.id)); this.avisar('Rol quitado.', 'exito'); },
        error: (err) => this.avisar(textoError(err, 'No se pudo quitar el rol.'), 'error'),
      }));
  }

  // ===== Cargos =====
  asignarCargo(): void {
    this.cargoForm.reset({ nombreCargo: '', fechaInicio: hoyISO(), fechaFin: null });
    this.abrir(this.dlgCargo, () => {
      this.cargoForm.markAllAsTouched();
      if (this.cargoForm.invalid) return false;
      const v = this.cargoForm.getRawValue();
      if (/^(DELEGADA|ADMIN|ADMINISTRATIVO|USUARIA)S?$/i.test(v.nombreCargo.trim())) { this.errorDlg.set('DELEGADA no es un cargo: es un rol que se da desde Periodos de delegada.'); return false; }
      if (v.fechaFin && v.fechaFin < v.fechaInicio) { this.errorDlg.set('La fecha de fin no puede ser anterior a la fecha de inicio.'); return false; }
      const ingreso = this.u()?.fechaIngreso;
      if (ingreso && v.fechaInicio < ingreso) { this.errorDlg.set('El cargo no puede empezar antes de su fecha de ingreso.'); return false; }
      this.cS.insert({ idCargo: null, idUsuario: this.id, apodoUsuario: '', nombreCargo: v.nombreCargo.trim(), fechaInicio: v.fechaInicio, fechaFin: v.fechaFin || null }).subscribe({
        next: (c) => { this.cargos.update((l) => [c, ...l]); this.cerrarDlg(); this.avisar('Cargo asignado.', 'exito'); },
        error: (err) => this.errorDlg.set(textoError(err, 'No se pudo asignar el cargo.')),
      });
      return true;
    });
  }

  quitarCargo(c: CargoInstitucionalDTO): void {
    this.confirmar('¿Eliminar este cargo?', `Se quitará "${c.nombreCargo}" de la ficha.`, 'Sí, eliminar', () =>
      this.cS.delete(c.idCargo!).subscribe({
        next: () => { this.cargos.update((l) => l.filter((x) => x.idCargo !== c.idCargo)); this.avisar('Cargo eliminado.', 'exito'); },
        error: (err) => this.avisar(textoError(err, 'No se pudo eliminar el cargo.'), 'error'),
      }));
  }

  // ===== Restricciones =====
  registrarRestriccion(): void {
    this.restriccionForm.reset({ descripcion: '', observaciones: '' });
    this.abrir(this.dlgRestriccion, () => {
      this.restriccionForm.markAllAsTouched();
      if (this.restriccionForm.invalid) return false;
      const v = this.restriccionForm.getRawValue();
      const desc = v.descripcion.trim();
      if (!desc) { this.errorDlg.set('Escribe la restricción.'); return false; }
      if (this.restricciones().some((r) => r.descripcion?.trim().toLowerCase() === desc.toLowerCase())) {
        this.errorDlg.set('Ya tiene registrada esa restricción.');
        return false;
      }
      this.reS.insert({ idRestriccion: null as any, descripcion: desc, observaciones: v.observaciones.trim(), activa: true, idUsuario: this.id }).subscribe({
        next: (r) => { this.restricciones.update((l) => [...l, r]); this.cerrarDlg(); this.avisar('Restricción registrada.', 'exito'); },
        error: (err) => this.errorDlg.set(textoError(err, 'No se pudo registrar la restricción.')),
      });
      return true;
    });
  }

  cambiarRestriccion(r: RestriccionAlimentariaDTO): void {
    if (this.ocupado()) return;
    this.ocupado.set('r' + r.idRestriccion);
    this.reS.update({ ...r, activa: !r.activa }).subscribe({
      next: (g) => {
        this.restricciones.update((l) => l.map((x) => (x.idRestriccion === r.idRestriccion ? g : x)));
        this.ocupado.set(null);
        this.avisar(g.activa ? 'Restricción activada.' : 'Restricción desactivada.', 'exito');
      },
      error: (err) => { this.ocupado.set(null); this.avisar(textoError(err, 'No se pudo cambiar.'), 'error'); },
    });
  }

  // ===== Cuenta =====
  restablecer(): void {
    this.claveCtrl.setValue(generarTemporal());
    const u = this.u()!;
    const activar = !u.enabled;
    this.abrir(this.dlgClave, () => {
      if (this.claveCtrl.invalid) return false;
      const clave = this.claveCtrl.value;
      const peticion: Observable<unknown> = activar ? this.uS.cambiarEstado(u.id, true, clave) : this.uS.restablecerPassword(u.id, { passwordActual: null, passwordNueva: clave });
      peticion.subscribe({
        next: () => {
          this.cerrarDlg();
          this.avisar(activar ? `Cuenta activada. Pásale a ${u.apodo} su contraseña temporal.` : `Contraseña restablecida. Pásale a ${u.apodo} la temporal.`, 'exito');
          this.cargar();
        },
        error: (err: unknown) => this.errorDlg.set(textoError(err, 'No se pudo guardar la contraseña.')),
      });
      return true;
    }, { activar });
  }

  darDeBaja(): void {
    const u = this.u()!;
    if (yoDe(this.todas)?.id === u.id) {
      this.avisar('No puedes dar de baja tu propia cuenta.', 'error');
      return;
    }
    this.confirmar(`¿Dar de baja a ${u.apodo}?`, 'No se borra: queda desactivada, se guarda su fecha de egreso y no podrá entrar. Puedes activarla otra vez.', 'Sí, dar de baja', () =>
      this.uS.darDeBaja(u.id).subscribe({
        next: () => { this.avisar('Cuenta dada de baja.', 'exito'); this.cargar(); },
        error: (err) => this.avisar(textoError(err, 'No se pudo dar de baja.'), 'error'),
      }));
  }

  editar(): void {
    void this.router.navigate(['/chicas/usuarias'], { queryParams: { editar: this.id } });
  }

  // ===== Ventanas =====
  private accion: (() => boolean) | null = null;
  private ref: any = null;

  private abrir(t: TemplateRef<any>, accion: () => boolean, data: any = {}): void {
    this.errorDlg.set(null);
    this.accion = accion;
    this.ref = this.dialog.open(t, { width: '460px', panelClass: 'dlg-rb', data, autoFocus: 'first-tabbable' });
  }

  aceptarDlg(): void {
    this.errorDlg.set(null);
    this.accion?.();
  }

  cerrarDlg(): void {
    this.ref?.close();
  }

  generarClave(): void {
    this.claveCtrl.setValue(generarTemporal());
  }

  confirmacion = { titulo: '', detalle: '', boton: '' };
  private confirmar(titulo: string, detalle: string, boton: string, si: () => void): void {
    this.confirmacion = { titulo, detalle, boton };
    this.dialog.open(this.dlgConfirmar, { width: '440px', panelClass: 'dlg-rb' }).afterClosed().subscribe((ok) => ok && si());
  }

  mal(c: FormControl | null | undefined): boolean {
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  avisar(texto: string, tipo: 'exito' | 'error'): void {
    this.snack.open(texto, 'Cerrar', { duration: 4500, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
