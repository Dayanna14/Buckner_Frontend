import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AvisoInsertDTO } from '../../../models/AvisoInsertDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Usersservice } from '../../../services/usersservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';

// Publicar un aviso (delegada o administración), con la vista de cómo lo verán las chicas
@Component({
  selector: 'app-avisoinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './avisoinsertcomponent.html',
  styleUrl: './avisoinsertcomponent.css',
})
export class Avisoinsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  miId: number | null = null;
  miApodo: string = '';
  totalChicas: number = 0;
  chicas: number[] = [];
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
    private nS: Notificacionesservice,
  ) {}

  ngOnInit(): void {
    // Si viene de Yady («Usar este aviso»), el texto ya llega escrito
    const texto = (this.route.snapshot.queryParamMap.get('texto') ?? '').slice(0, 500);
    this.form = this.fb.group({
      tipo: ['REUNION', Validators.required],
      titulo: [texto.slice(0, 60), [Validators.required, Validators.maxLength(120)]],
      mensaje: [texto, [Validators.required, Validators.maxLength(450)]],
      cuando: [''],
    });
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; this.miApodo = u.apodo || u.username; this.cdr.detectChanges(); } });
    this.uS.listarActivas().subscribe({ next: (l) => { this.totalChicas = l.length; this.chicas = l.map((u) => u.id); this.cdr.detectChanges(); } });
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

  registrar(): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      this.notificar('Escribe el título y el mensaje', 'advertencia');
      return;
    }
    const dto: AvisoInsertDTO = {
      idAviso: null,
      titulo: this.v.titulo.trim(),
      mensaje: this.mensajeFinal,
      tipo: this.v.tipo,
      activo: true,
      idUsuario: this.miId ?? 0,
      fechaPublicacion: this.ahora(),
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: (a) => {
        // El backend solo avisa cuando se edita un aviso: al publicarlo, la notificación la manda la app
        this.nS.avisarVarias(this.chicas.filter((id) => id !== this.miId), 'AVISO', `Nuevo aviso: ${dto.titulo}`, a?.idAviso ?? null).subscribe();
        this.notificar('Aviso publicado', 'exito');
        this.router.navigate(['/avisos/listar']);
      },
      error: (err) => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo publicar', 'error');
      },
    });
  }
}
