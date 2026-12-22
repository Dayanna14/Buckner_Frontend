import { catchError, forkJoin, Observable, of } from 'rxjs';
import { Turnoservice } from '../../../services/turnoservice';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Roleservice } from '../../../services/roleservice';
import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

type Filtro = 'todas' | 'aldia' | 'necesitan' | 'egresar' | 'baja';

@Component({
  selector: 'app-usuarioslistcomponent',
  imports: [MatTableModule, MatPaginatorModule, MatIconModule, MatButtonModule, MatDialogModule, MatSnackBarModule, RouterLink, MatSlideToggleModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatMenuModule, MatTooltipModule],
  templateUrl: './usuarioslistcomponent.html',
  styleUrl: './usuarioslistcomponent.css',
})
export class Usuarioslistcomponent implements OnInit {
  dataSource = new MatTableDataSource<UsersListDTO>();
  displayedColumns: string[] = ['usuaria', 'rol', 'ingreso', 'estado', 'acciones'];
  cargando = true;
  todas: UsersListDTO[] = [];
  filtro: Filtro = 'todas';
  zonas = new Map<number, string>();
  necesita = new Map<number, string>();
  texto = '';
  rol: string = '';
  readonly filtros: { clave: Filtro; texto: string }[] = [
    { clave: 'todas', texto: 'Todas' },
    { clave: 'aldia', texto: 'Al día' },
    { clave: 'necesitan', texto: 'Necesitan algo' },
    { clave: 'egresar', texto: 'Por egresar' },
    { clave: 'baja', texto: 'De baja' },
  ];
  private readonly colores = ['#cba2ea', '#91d2f4', '#ed9e6f', '#f2c38b', '#2fb37f', '#9fb3d1'];

  // Contraseña temporal que escribe la asistenta (mismas reglas que el backend: 8 a 72)
  temporal = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8), Validators.maxLength(72)] });

  @ViewChild('dialogTemporal') dialogTemporal!: TemplateRef<any>;
  @ViewChild('dialogDesactivar') dialogDesactivar!: TemplateRef<any>;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private xS: Usersservice,
    private loginService: Loginservice,
    private rS: Roleservice,
    private tS: Turnoservice,
    private eS: Entregalimpiezaservice,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  // La asistenta ve la barra lateral; la delegada, la barra de abajo
  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    // Las usuarias y sus roles vienen de dos endpoints: /api/users y /api/roles
    this.cargando = true;
    const mes = new Date().toISOString().slice(0, 7);
    forkJoin({
      usuarias: this.xS.list(), roles: this.rS.list(),
      turnos: this.tS.list().pipe(catchError(() => of([]))),
      entregas: this.eS.list().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ usuarias, roles, turnos, entregas }) => {
        const admins = roles.filter(r => r.rol === 'ADMIN').map(r => r.userId);
        this.todas = usuarias.filter(u => !admins.includes(u.id)).map(u => ({ ...u, roles: roles.filter(r => r.userId === u.id).map(r => r.rol) }));
        // Zona de limpieza de este mes y si algo de su limpieza quedó por corregir
        this.zonas = new Map(turnos.filter(t => t.zonaNombre && t.fechaInicio <= `${mes}-31` && t.fechaFin >= `${mes}-01`).map(t => [t.usuarioId, ' ' + t.zonaNombre!]));
        const turnoDe = new Map(turnos.map(t => [t.idTurno, t.usuarioId]));
        this.necesita = new Map();
        entregas.filter(e => (e.fecha ?? '').startsWith(mes) && (e.estado === 'OBSERVADA' || e.estado === 'RECHAZADA'))
          .forEach(e => { const id = turnoDe.get(e.turnoIdTurno); if (id) this.necesita.set(id, 'Limpieza por corregir'); });
        this.cargando = false;
        this.aplicar();
        this.dataSource.paginator = this.paginator;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.notificar('No se pudo cargar la lista', 'error'); this.cdr.detectChanges(); },
    });
  }

  buscar(valor: string): void {
    this.texto = valor.trim().toLowerCase();
    this.aplicar();
  }

  // RF-08: también por rol
  filtrarRol(rol: string): void {
    this.rol = rol;
    this.aplicar();
  }

  filtrar(clave: Filtro): void {
    this.filtro = clave;
    this.aplicar();
  }

  cantidad(clave: Filtro): number {
    return this.todas.filter(u => this.cumple(u, clave)).length;
  }

  private cumple(u: UsersListDTO, clave: string): boolean {
    if (clave === 'baja') return !u.enabled;
    if (!u.enabled) return false;
    const e = this.estado(u).clave;
    if (clave === 'aldia') return e === 'aldia';
    if (clave === 'necesitan') return e === 'necesita' || e === 'induccion';
    if (clave === 'egresar') return e === 'egresa';
    return true;
  }

  // Lo que se muestra a la derecha de cada chica
  estado(u: UsersListDTO): { clave: string; texto: string; color: string } {
    if (!u.enabled) return { clave: 'baja', texto: 'De baja', color: '' };
    if (u.fechaEgreso) {
      const dias = Math.round((new Date(u.fechaEgreso + 'T00:00:00').getTime() - Date.now()) / 864e5);
      if (dias >= 0 && dias <= 30) return { clave: 'egresa', texto: `Egresa en ${dias} días`, color: 'rojo' };
    }
    if (this.necesita.has(u.id)) return { clave: 'necesita', texto: this.necesita.get(u.id)!, color: 'amarillo' };
    if (!u.induccionCompleta) return { clave: 'induccion', texto: 'En inducción', color: '' };
    return { clave: 'aldia', texto: 'Al día', color: 'verde' };
  }

  private aplicar(): void {
    this.dataSource.data = this.todas.filter(u =>
      this.cumple(u, this.filtro) &&
      (!this.rol || (u.roles ?? []).includes(this.rol)) &&
      (!this.texto || u.apodo?.toLowerCase().includes(this.texto) || u.username?.toLowerCase().includes(this.texto) || (this.zonas.get(u.id) ?? '').toLowerCase().includes(this.texto)));
    this.paginator?.firstPage();
  }

  iniciales(nombre: string): string {
    return (nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '?';
  }

  color(id: number): string {
    return this.colores[(id ?? 0) % this.colores.length];
  }

  // Propone una contraseña temporal fácil de dictar (ej.: Casa-7K2m-Lima)
  generar(): void {
    const palabras = ['Casa', 'Luna', 'Sol', 'Lima', 'Beca', 'Red', 'Mar', 'Flor'];
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const n = new Uint32Array(6);
    crypto.getRandomValues(n);
    const medio = Array.from(n.slice(0, 4), x => letras[x % letras.length]).join('');
    this.temporal.setValue(`${palabras[n[4] % palabras.length]}-${medio}-${palabras[n[5] % palabras.length]}`);
    this.temporal.markAsTouched();
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  // Activar: la asistenta pone una contraseña temporal y se la pasa a la chica.
  // Dar de baja: el backend no borra a nadie; la desactiva y guarda su fecha de egreso.
  cambiarEstado(obj: UsersListDTO): void {
    const nuevo = !obj.enabled;
    if (nuevo) {
      this.pedirTemporal(obj, 'activar');
      return;
    }
    this.dialog.open(this.dialogDesactivar, { data: obj, width: '440px', panelClass: 'dlg-rb' })
      .afterClosed()
      .subscribe(confirmado => {
        if (!confirmado) { this.listar(); return; }
        this.xS.darDeBaja(obj.id!).subscribe({
          next: () => { this.notificar('Cuenta dada de baja', 'exito'); this.listar(); },
          error: err => { this.notificar(err?.error?.message ?? 'No se pudo desactivar la cuenta', 'error'); this.listar(); },
        });
      });
  }

  restablecer(obj: UsersListDTO): void {
    this.pedirTemporal(obj, 'restablecer');
  }

  private pedirTemporal(obj: UsersListDTO, modo: 'activar' | 'restablecer'): void {
    this.generar();
    this.dialog.open(this.dialogTemporal, { data: { obj, modo }, width: '440px', panelClass: 'dlg-rb' })
      .afterClosed()
      .subscribe(confirmado => {
        if (!confirmado || this.temporal.invalid) { this.listar(); return; }
        const clave = this.temporal.value;
        const peticion: Observable<unknown> = modo === 'activar'
          ? this.xS.cambiarEstado(obj.id!, true, clave)
          : this.xS.restablecerPassword(obj.id!, { passwordActual: null, passwordNueva: clave });
        peticion.subscribe({
          next: () => {
            this.notificar(modo === 'activar'
              ? `Cuenta de ${obj.apodo} activada. Pásale su contraseña temporal.`
              : `Contraseña de ${obj.apodo} restablecida. Pásale la temporal.`, 'exito');
            this.listar();
          },
          error: err => { this.notificar(err?.error?.message ?? 'No se pudo guardar la contraseña', 'error'); this.listar(); },
        });
      });
  }

}
