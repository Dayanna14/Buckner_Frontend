import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ComprobanteInsertDTO } from '../../../models/ComprobanteInsertDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Usersservice } from '../../../services/usersservice';

// Subir factura: quien compró registra la boleta y cuánto vuelto devuelve
import { Subirfotocomponent } from '../../subirfotocomponent/subirfotocomponent';
import { Cloudinaryservice } from '../../../services/cloudinaryservice';

@Component({
  selector: 'app-comprobantesubircomponent',
  imports: [Subirfotocomponent, CurrencyPipe, ReactiveFormsModule, RouterLink, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatSnackBarModule],
  templateUrl: './comprobantesubircomponent.html',
  styleUrl: './comprobantesubircomponent.css',
})
export class Comprobantesubircomponent implements OnInit {
  form!: FormGroup;
  listas: ListaCompraListDTO[] = [];
  miId: number | null = null;
  guardando: boolean = false;

  constructor(
    public cloud: Cloudinaryservice,
    private fb: FormBuilder,
    private cS: Comprobanteservice,
    private lS: Listacompraservice,
    private uS: Usersservice,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      listaIdLista: [null, Validators.required],
      serie: ['', Validators.maxLength(10)],
      numero: ['', Validators.maxLength(15)],
      fecha: [this.hoy(), Validators.required],
      montoRecibido: [null, Validators.min(0)],
      total: [null, [Validators.required, Validators.min(0)]],
      fotoUrl: ['', Validators.maxLength(300)],
    });
    this.uS.yo().subscribe({ next: yo => { this.miId = yo.id; } });
    this.lS.list().subscribe({
      next: data => {
        this.listas = [...data].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
        // Si viene desde Compras (?lista=id) ya queda elegida
        const pre = Number(this.route.snapshot.queryParamMap.get('lista'));
        this.form.patchValue({ listaIdLista: pre || this.listas[0]?.idLista || null });
        this.cdr.detectChanges();
      },
    });
  }

  get vuelto(): number | null {
    const v = this.form.value;
    return v.montoRecibido !== null && v.total !== null ? Number(v.montoRecibido) - Number(v.total) : null;
  }

  registrar(): void {
    if (this.form.invalid || this.guardando || this.miId === null) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const dto: ComprobanteInsertDTO = {
      idComprobante: 0,
      listaIdLista: Number(v.listaIdLista),
      usuarioId: this.miId,
      serie: v.serie ?? '',
      numero: v.numero ?? '',
      fecha: v.fecha,
      montoRecibido: v.montoRecibido === null || v.montoRecibido === '' ? null : Number(v.montoRecibido),
      total: Number(v.total),
      fotoUrl: v.fotoUrl || null,
      leidoPorIa: false,
      confirmadoPorId: null,
      vueltoRecibido: false,
    };
    this.guardando = true;
    this.cS.insert(dto).subscribe({
      next: () => {
        this.snackBar.open('Factura guardada. ¡Gracias!', 'Cerrar', { duration: 3000, panelClass: ['noti-exito'] });
        this.router.navigate(['/inicio']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.snackBar.open(err?.error?.message ?? 'No se pudo guardar', 'Cerrar', { duration: 4000, panelClass: ['noti-error'] });
      },
    });
  }

  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
