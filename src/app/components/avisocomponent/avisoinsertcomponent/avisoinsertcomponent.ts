import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AvisoInsertDTO } from '../../../models/AvisoInsertDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-avisoinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './avisoinsertcomponent.html',
  styleUrl: './avisoinsertcomponent.css',
})
export class Avisoinsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;

  miId: number | null = null; // id de quien usa la app (para autora / confirmó)

  constructor(
    private fb: FormBuilder,
    private xS: Avisoservice,
    private uS: Usersservice,
    private loginService: Loginservice,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
  ) {}

  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      // Si viene de Yady («Usar este aviso»), el texto ya llega escrito
      texto: [(this.route.snapshot.queryParamMap.get('texto') ?? '').slice(0, 500), [Validators.required, Validators.maxLength(500)]],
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

  // Fecha y hora de ahora, como "AAAA-MM-DDTHH:mm:ss"
  ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${this.hoy()}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  registrar(): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      this.notificar('Completa los campos obligatorios', 'advertencia');
      return;
    }
    const v = this.form.value;
    const dto: AvisoInsertDTO = {
      idAviso: 0,
      texto: v.texto ?? '',
      autorId: this.miId ?? 0,
      fecha: this.ahora(),
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.notificar('Aviso registrado correctamente', 'exito');
        this.router.navigate(['/avisos/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }
}
