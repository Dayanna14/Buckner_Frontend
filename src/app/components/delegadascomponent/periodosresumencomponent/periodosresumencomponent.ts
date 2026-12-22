import { Component, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Pestanascomponent, PESTANAS_DELEGADAS } from '../../pestanascomponent/pestanascomponent';
import { Periodoservice } from '../../../services/periodoservice';
import { Usersservice } from '../../../services/usersservice';
import { PeriodoDelegadaDTO } from '../../../models/PeriodoDelegadaDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { apodoDe, fechaCorta, hoyISO, iniciales, opcionesUsuarias, textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { chipPeriodo, validarPeriodo } from '../periodos-reglas';

// Mockup 04_admin_11: Periodos de delegada (resumen)
@Component({
  selector: 'app-periodosresumencomponent',
  imports: [RouterLink, ReactiveFormsModule, MatIconModule, MatDialogModule, MatSnackBarModule, Pestanascomponent],
  templateUrl: './periodosresumencomponent.html',
  styleUrl: './periodosresumencomponent.css',
})
export class Periodosresumencomponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pS = inject(Periodoservice);
  private readonly uS = inject(Usersservice);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  @ViewChild('dlgTerminar') dlgTerminar!: TemplateRef<any>;

  readonly pestanas = PESTANAS_DELEGADAS;
  readonly fechaCorta = fechaCorta;
  readonly chip = chipPeriodo;
  readonly iniciales = iniciales;

  cargando = signal(true);
  periodos = signal<PeriodoDelegadaDTO[]>([]);
  usuarias = signal<UsersListDTO[]>([]);
  guardando = signal(false);
  error = signal<string | null>(null);
  errorTerminar = signal<string | null>(null);

  readonly activa = computed(() => this.periodos().find((p) => p.estado === 'ACTIVA') ?? null);
  readonly opciones = computed(() => opcionesUsuarias(this.usuarias()));
  readonly diasQueFaltan = computed(() => {
    const a = this.activa();
    if (!a) return 0;
    const [y, m, d] = a.fechaFin.split('-').map(Number);
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((new Date(y, m - 1, d).getTime() - hoy.getTime()) / 86400000));
  });

  form = new FormGroup({
    idUsuario: new FormControl<number | null>(null, Validators.required),
    fechaInicio: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fechaFin: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  terminar = new FormGroup({
    fechaFinEfectiva: new FormControl(hoyISO(), { nonNullable: true, validators: Validators.required }),
    motivoCambio: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(200)] }),
  });

  ngOnInit(): void {
    // Viene del sorteo: deja elegida a la candidata aprobada
    const c = Number(this.route.snapshot.queryParamMap.get('candidata'));
    if (c) this.form.controls.idUsuario.setValue(c);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({ periodos: this.pS.list(), usuarias: this.uS.list() }).subscribe({
      next: ({ periodos, usuarias }) => {
        this.usuarias.set(usuarias);
        this.periodos.set([...periodos].sort((a, b) => (b.fechaInicio ?? '').localeCompare(a.fechaInicio ?? '')));
        this.cargando.set(false);
        // Propone empezar al día siguiente de que termine la delegada actual
        if (!this.form.controls.fechaInicio.value) {
          const ultima = this.periodos().filter((p) => p.estado === 'ACTIVA' || p.estado === 'PROGRAMADA').map((p) => p.fechaFin).sort().pop();
          if (ultima) {
            const [y, m, d] = ultima.split('-').map(Number);
            const sig = new Date(y, m - 1, d + 1);
            this.form.controls.fechaInicio.setValue(`${sig.getFullYear()}-${String(sig.getMonth() + 1).padStart(2, '0')}-${String(sig.getDate()).padStart(2, '0')}`);
          }
        }
      },
      error: (err) => { this.cargando.set(false); this.avisar(textoError(err, 'No se pudo cargar.'), 'error'); },
    });
  }

  apodo(id: number | null): string {
    return apodoDe(this.usuarias(), id);
  }

  nombreCompleto(id: number | null): string {
    return this.usuarias().find((u) => u.id === id)?.apodo ?? '—';
  }

  fechaLarga(v: string): string {
    const [a, m, d] = v.split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  mal(c: FormControl): boolean {
    return c.invalid && (c.touched || c.dirty);
  }

  // Programar: un período PROGRAMADA; el sistema lo activa solo el día de inicio
  programar(): void {
    this.form.markAllAsTouched();
    this.error.set(null);
    if (this.form.invalid) { this.error.set('Completa usuaria, inicio y fin.'); return; }
    const v = this.form.getRawValue();
    const nuevo: PeriodoDelegadaDTO = {
      idPeriodo: null, idUsuario: v.idUsuario, fechaInicio: v.fechaInicio, fechaFin: v.fechaFin, estado: 'PROGRAMADA',
      motivoCambio: null, fechaFinEfectiva: null, idRegistradoPor: yoDe(this.usuarias())?.id ?? null, fechaRegistro: null,
    };
    if (v.fechaInicio < hoyISO()) { this.error.set('La fecha de inicio no puede estar en el pasado.'); return; }
    const regla = validarPeriodo(nuevo, this.periodos(), this.usuarias());
    if (regla) { this.error.set(regla); return; }
    this.guardando.set(true);
    this.pS.guardarConRol(nuevo, true).subscribe({
      next: () => {
        this.guardando.set(false);
        this.avisar(`Periodo programado para ${this.apodo(v.idUsuario)}. Empieza solo el ${fechaCorta(v.fechaInicio)}.`, 'exito');
        this.form.reset({ idUsuario: null, fechaInicio: '', fechaFin: '' });
        this.cargar();
      },
      error: (err) => { this.guardando.set(false); this.error.set(textoError(err, 'No se pudo programar.')); },
    });
  }

  // Terminar antes: ANTICIPADA con su motivo y fecha; se le quita el rol DELEGADA
  abrirTerminar(): void {
    this.terminar.reset({ fechaFinEfectiva: hoyISO(), motivoCambio: '' });
    this.errorTerminar.set(null);
    this.dialog.open(this.dlgTerminar, { width: '460px', panelClass: 'dlg-rb' });
  }

  confirmarTerminar(ref: { close: () => void }): void {
    this.terminar.markAllAsTouched();
    const a = this.activa();
    if (!a || this.terminar.invalid) { this.errorTerminar.set('Escribe el motivo y la fecha.'); return; }
    const v = this.terminar.getRawValue();
    const cambio = { ...a, estado: 'ANTICIPADA', motivoCambio: v.motivoCambio.trim(), fechaFinEfectiva: v.fechaFinEfectiva };
    const regla = validarPeriodo(cambio, this.periodos(), this.usuarias());
    if (regla) { this.errorTerminar.set(regla); return; }
    if (v.fechaFinEfectiva > hoyISO()) { this.errorTerminar.set('La fecha en que termina no puede ser futura.'); return; }
    this.pS.guardarConRol(cambio, false).subscribe({
      next: (g) => { ref.close(); this.avisar(g.aviso ?? `Terminó el período de ${this.apodo(a.idUsuario)}.`, g.aviso ? 'error' : 'exito'); this.cargar(); },
      error: (err) => this.errorTerminar.set(textoError(err, 'No se pudo terminar el período.')),
    });
  }

  avisar(texto: string, tipo: 'exito' | 'error'): void {
    this.snack.open(texto, 'Cerrar', { duration: 5000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
