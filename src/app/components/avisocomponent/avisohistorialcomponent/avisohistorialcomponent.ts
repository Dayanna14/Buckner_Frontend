import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { HistorialAvisoDTO } from '../../../models/HistorialAvisoDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Historialavisoservice } from '../../../services/historialavisoservice';
import { Usersservice } from '../../../services/usersservice';
import { Roleservice } from '../../../services/roleservice';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { conRoles } from '../../usuarioscomponent/usuarias-util';
import { Loginservice } from '../../../services/loginservice';

// Buscar avisos por fecha y autora (RF-114) y ver su historial de cambios (RF-120)
@Component({
  selector: 'app-avisohistorialcomponent',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './avisohistorialcomponent.html',
  styleUrl: './avisohistorialcomponent.css',
})
export class Avisohistorialcomponent implements OnInit {
  avisos: AvisoListDTO[] = [];
  autoras: UsersListDTO[] = [];
  inicio: string = '';
  fin: string = '';
  idAutora: number | null = null;
  retirados: boolean = true;
  abierto: number | null = null;
  cambios: HistorialAvisoDTO[] = [];
  cargando: boolean = true;
  readonly volver: string;
  // El backend solo le devuelve los avisos retirados a la administración
  readonly esAdmin: boolean;

  constructor(
    private aS: Avisoservice,
    private hS: Historialavisoservice,
    private uS: Usersservice,
    private roS: Roleservice,
    loginS: Loginservice,
    private cdr: ChangeDetectorRef,
  ) {
    this.esAdmin = loginS.hasAnyRole(['ADMIN']);
    this.volver = this.esAdmin ? '/avisos/panel' : '/avisos/listar';
    this.retirados = this.esAdmin;
  }

  ngOnInit(): void {
    const hoy = new Date();
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.inicio = iso(new Date(hoy.getFullYear(), hoy.getMonth() - 2, 1));
    this.fin = iso(hoy);
    forkJoin({ us: this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))), ro: this.roS.list().pipe(catchError(() => of([] as RoleListDTO[]))) }).subscribe(({ us, ro }) => {
      this.autoras = conRoles(us, ro).filter((x) => (x.roles ?? []).some((r) => r === 'ADMIN' || r === 'DELEGADA')).sort((a, b) => (a.apodo ?? '').localeCompare(b.apodo ?? ''));
      this.cdr.detectChanges();
    });
    this.buscar();
  }

  buscar(): void {
    this.cargando = true;
    this.abierto = null;
    this.aS.buscar(this.inicio || null, this.fin || null, this.idAutora, this.retirados).pipe(catchError(() => of([] as AvisoListDTO[]))).subscribe((a) => {
      this.avisos = [...a].sort((x, y) => y.fechaPublicacion.localeCompare(x.fechaPublicacion));
      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  verCambios(a: AvisoListDTO): void {
    if (this.abierto === a.idAviso) { this.abierto = null; return; }
    this.abierto = a.idAviso;
    this.cambios = [];
    this.hS.listarPorAviso(a.idAviso).pipe(catchError(() => of([] as HistorialAvisoDTO[]))).subscribe((h) => {
      this.cambios = [...h].sort((x, y) => (y.fecha ?? '').localeCompare(x.fecha ?? ''));
      this.cdr.detectChanges();
    });
  }

  fecha(f: string | null): string {
    return f ? new Date(f).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  }

  textoAccion(a: string): string {
    return a === 'RETIRO' || a === 'RETIRADO' ? 'Lo retiró' : a === 'MODIFICACION' ? 'Lo editó' : a.charAt(0) + a.slice(1).toLowerCase();
  }
}
