import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { AvisoInsertDTO } from '../../../models/AvisoInsertDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Usersservice } from '../../../services/usersservice';

// Editar un aviso: mismo diseño que «Publicar un aviso»
@Component({
  selector: 'app-avisoupdatecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './avisoupdatecomponent.html',
  styleUrl: './avisoupdatecomponent.css',
})
export class Avisoupdatecomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  id: number = 0;
  original: AvisoListDTO | null = null;
  noEncontrado: boolean = false;
  miId: number | null = null;
  miApodo: string = '';
  totalChicas: number = 0;
  tipos = [
    { valor: 'REUNION', nombre: 'Reunión' },
    { valor: 'INFORMATIVO', nombre: 'Informativo' },
    { valor: 'URGENTE', nombre: 'Urgente' },
    { valor: 'LIMPIEZA', nombre: 'Limpieza' },
  ];

  constructor(
    private fb: FormBuilder,
    private xS: Avisoservice,
    private uS: Usersservice,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      tipo: ['INFORMATIVO', Validators.required],
      titulo: ['', [Validators.required, Validators.maxLength(120)]],
      mensaje: ['', [Validators.required, Validators.maxLength(450)]],
      cuando: [''],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.id) { this.noEncontrado = true; return; }
    this.buscarPorId();
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; this.miApodo = u.apodo || u.username; this.cdr.detectChanges(); } });
    this.uS.listarActivas().subscribe({ next: (l) => { this.totalChicas = l.length; this.cdr.detectChanges(); } });
  }

  buscarPorId(): void {
    this.xS.listId(this.id).subscribe({
      next: (data: AvisoListDTO) => {
        this.original = data;
        // La fecha de la reunión ya va escrita en el mensaje: se edita ahí mismo
        this.form.patchValue({ tipo: data.tipo, titulo: data.titulo, mensaje: data.mensaje });
        this.cdr.detectChanges();
      },
      error: () => { this.noEncontrado = true; this.cdr.detectChanges(); },
    });
  }

  get v() {
    return this.form.value;
  }

  // Lo que se guarda en «mensaje»: la fecha de la reunión va en la primera línea
  get mensajeFinal(): string {
    const cuando = this.v.tipo === 'REUNION' && this.v.cuando ? `Reunión: ${this.fechaBonita(this.v.cuando)}\n` : '';
    return (cuando + (this.v.mensaje ?? '')).slice(0, 500);
  }

  fechaBonita(valor: string): string {
    const d = new Date(valor);
    return isNaN(d.getTime()) ? valor : d.toLocaleString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  }

  nombreTipo(tipo: string): string {
    return this.tipos.find((t) => t.valor === tipo)?.nombre ?? tipo;
  }

  color(tipo: string): string {
    return { URGENTE: 'naranja', REUNION: 'morado', LIMPIEZA: 'verde' }[tipo] ?? '';
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  actualizar(): void {
    if (this.form.invalid || this.guardando || !this.original) {
      this.form.markAllAsTouched();
      this.notificar('Escribe el título y el mensaje', 'advertencia');
      return;
    }
    const dto: AvisoInsertDTO = {
      idAviso: this.id,
      titulo: this.v.titulo.trim(),
      mensaje: this.mensajeFinal,
      tipo: this.v.tipo,
      activo: this.original.activo,
      idUsuario: this.original.idUsuario,
      fechaPublicacion: this.original.fechaPublicacion,
    };
    this.guardando = true;
    this.xS.update(dto).subscribe({
      next: () => {
        this.notificar('Aviso actualizado', 'exito');
        this.router.navigate(['/avisos/listar']);
      },
      error: (err) => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo guardar los cambios', 'error');
      },
    });
  }
}
