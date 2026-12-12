import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ZonaInsertDTO } from '../../../models/ZonaInsertDTO';
import { ZonaListDTO } from '../../../models/ZonaListDTO';
import { Zonaservice } from '../../../services/zonaservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-zonaupdatecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSlideToggleModule],
  templateUrl: './zonaupdatecomponent.html',
  styleUrl: './zonaupdatecomponent.css',
})
export class Zonaupdatecomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  id: number = 0;
  noEncontrado: boolean = false;

  original: ZonaListDTO | null = null; // se conserva lo que no se edita aquí

  constructor(
    private fb: FormBuilder,
    private xS: Zonaservice,
    private loginService: Loginservice,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.maxLength(40)]],
      orden: [null, [Validators.min(0)]],
      activa: [true],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.id) {
      this.noEncontrado = true;
      return;
    }
    this.buscarPorId();

  }

  buscarPorId(): void {
    this.xS.listId(this.id).subscribe({
      next: (data: ZonaListDTO) => {
        this.original = data;
        this.form.patchValue({
          nombre: data.nombre,
          orden: data.orden,
          activa: data.activa,
        });
        this.cdr.detectChanges();
      },
      error: () => {
        this.noEncontrado = true;
        this.cdr.detectChanges();
      },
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

  actualizar(): void {
    if (this.form.invalid || this.guardando || !this.original) {
      this.form.markAllAsTouched();
      this.notificar('Completa los campos obligatorios', 'advertencia');
      return;
    }
    const v = this.form.value;
    const dto: ZonaInsertDTO = {
      idZona: this.id,
      nombre: v.nombre ?? '',
      orden: Number(v.orden ?? 0),
      activa: !!v.activa,
    };
    this.guardando = true;
    this.xS.update(dto).subscribe({
      next: () => {
        this.notificar('Zona actualizada correctamente', 'exito');
        this.router.navigate(['/zonas/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo guardar los cambios', 'error');
      },
    });
  }
}
