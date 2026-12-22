import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ComprobanteInsertDTO } from '../../../models/ComprobanteInsertDTO';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { Listacompraservice } from '../../../services/listacompraservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-comprobanteinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './comprobanteinsertcomponent.html',
  styleUrl: './comprobanteinsertcomponent.css',
})
export class Comprobanteinsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;

  listaListacompra: ListaCompraListDTO[] = [];
  listaUsuarias: UsersListDTO[] = [];
  miId: number | null = null; // id de quien usa la app (para autora / confirmó)

  constructor(
    private fb: FormBuilder,
    private xS: Comprobanteservice,
    private listacompraS: Listacompraservice,
    private uS: Usersservice,
    private loginService: Loginservice,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      idLista: ['', [Validators.required]],
      idUsuario: ['', [Validators.required]],
      serie: ['', [Validators.maxLength(10)]],
      numero: ['', [Validators.maxLength(15)]],
      fecha: [this.hoy(), [Validators.required]],
      montoRecibido: [null, [Validators.min(0)]],
      total: [null, [Validators.required, Validators.min(0)]],
      fotoUrl: ['', [Validators.maxLength(300)]],
      leidoPorIa: [false],
      idConfirmadoPor: [false],
      vueltoRecibido: [false],
    });
    this.listacompraS.list().subscribe({
      next: data => { this.listaListacompra = data; this.cdr.detectChanges(); },
    });
    this.uS.listarActivas().subscribe({
      next: data => { this.listaUsuarias = data; this.cdr.detectChanges(); },
    });
    this.uS.yo().subscribe({
      next: u => { this.miId = u.id; },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  // Fecha de hoy en Lima, como "AAAA-MM-DD" (toISOString usa la hora de Londres)
  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  registrar(): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      this.notificar('Completa los campos obligatorios', 'advertencia');
      return;
    }
    const v = this.form.value;
    const dto: ComprobanteInsertDTO = {
      idComprobante: 0,
      idLista: Number(v.idLista),
      idUsuario: Number(v.idUsuario),
      serie: v.serie ?? '',
      numero: v.numero ?? '',
      fecha: v.fecha ?? '',
      montoRecibido: v.montoRecibido === null || v.montoRecibido === '' ? null : Number(v.montoRecibido),
      total: Number(v.total ?? 0),
      fotoUrl: v.fotoUrl || null,
      leidoPorIa: !!v.leidoPorIa,
      idConfirmadoPor: v.idConfirmadoPor ? this.miId : null,
      vueltoRecibido: v.vueltoRecibido ? Math.max(0, Number(v.montoRecibido ?? 0) - Number(v.total ?? 0)) : null,
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.notificar('Factura registrada correctamente', 'exito');
        this.router.navigate(['/facturas/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }
}
