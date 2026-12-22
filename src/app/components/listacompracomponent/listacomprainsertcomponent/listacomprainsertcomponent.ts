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
import { ListaCompraInsertDTO } from '../../../models/ListaCompraInsertDTO';
import { Listacompraservice } from '../../../services/listacompraservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-listacomprainsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './listacomprainsertcomponent.html',
  styleUrl: './listacomprainsertcomponent.css',
})
export class Listacomprainsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  opcionesTipo: string[] = ['MERCADO', 'MAKRO'];
  listaUsuarias: UsersListDTO[] = [];

  constructor(
    private fb: FormBuilder,
    private xS: Listacompraservice,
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
      tipo: ['MERCADO', [Validators.required]],
      fecha: [this.hoy(), [Validators.required]],
      idUsuario: ['', [Validators.required]],
      cerrada: [false],
    });
    this.uS.listarActivas().subscribe({
      next: data => { this.listaUsuarias = data; this.cdr.detectChanges(); },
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
    const dto: ListaCompraInsertDTO = {
      idLista: 0,
      tipo: v.tipo ?? '',
      fecha: v.fecha ?? '',
      idUsuario: Number(v.idUsuario),
      cerrada: !!v.cerrada,
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.notificar('Lista de compras registrada correctamente', 'exito');
        this.router.navigate(['/compras/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }
}
