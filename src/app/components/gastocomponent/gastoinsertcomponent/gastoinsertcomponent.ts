import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CategoriaGastoListDTO } from '../../../models/CategoriaGastoListDTO';
import { GastoInsertDTO } from '../../../models/GastoInsertDTO';
import { ComprobanteInsertDTO } from '../../../models/ComprobanteInsertDTO';
import { Gastoservice } from '../../../services/gastoservice';
import { Categoriagastoservice } from '../../../services/categoriagastoservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Cloudinaryservice } from '../../../services/cloudinaryservice';
import { Usersservice } from '../../../services/usersservice';
import { Ui } from '../../../services/uiservice';
import { Subirfotocomponent } from '../../subirfotocomponent/subirfotocomponent';

// Registrar un gasto: lo que se pagó con dinero de la casa (con su boleta si hay foto)
@Component({
  selector: 'app-gastoinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, Subirfotocomponent],
  templateUrl: './gastoinsertcomponent.html',
  styleUrl: './gastoinsertcomponent.css',
})
export class Gastoinsertcomponent implements OnInit {
  form!: FormGroup;
  categorias: CategoriaGastoListDTO[] = [];
  miId: number = 0;
  guardando: boolean = false;

  constructor(
    public cloud: Cloudinaryservice,
    private fb: FormBuilder,
    private gS: Gastoservice,
    private cS: Categoriagastoservice,
    private bS: Comprobanteservice,
    private uS: Usersservice,
    private ui: Ui,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      monto: [null, [Validators.required, Validators.min(0.01)]],
      idCategoria: [null, Validators.required],
      fecha: [this.hoy(), Validators.required],
      concepto: ['', [Validators.required, Validators.maxLength(150)]],
      fotoUrl: [''],
    });
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; } });
    this.cS.listarActivas().subscribe({
      next: (l) => {
        this.categorias = l;
        if (!this.form.value.idCategoria && l.length) this.form.patchValue({ idCategoria: l[0].idCategoria });
        this.cdr.detectChanges();
      },
    });
  }

  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  registrar(): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      this.ui.error('Completa el monto, la categoría y la descripción');
      return;
    }
    const v = this.form.value;
    const gasto: GastoInsertDTO = {
      idGasto: null, fecha: v.fecha, concepto: v.concepto.trim(), monto: Number(v.monto), idCategoria: Number(v.idCategoria),
      idRegistradoPor: this.miId, estado: 'REGISTRADO', idComprobante: null, justificacion: null, idJustificacionAutorizadaPor: null,
    };
    this.guardando = true;
    const guardarGasto = () => this.gS.insert(gasto).subscribe({
      next: () => { this.ui.exito('Gasto registrado'); this.router.navigate(['/gastos']); },
      error: (err) => { this.guardando = false; this.cdr.detectChanges(); this.ui.error(err?.error?.message ?? 'No se pudo registrar'); },
    });
    if (!v.fotoUrl) { guardarGasto(); return; }
    // Con foto: primero se guarda la boleta y el gasto queda unido a ella
    const boleta: ComprobanteInsertDTO = {
      idComprobante: 0, idLista: null, idUsuario: this.miId, serie: '', numero: '', fecha: v.fecha, total: Number(v.monto),
      montoRecibido: null, vueltoRecibido: null, fotoUrl: v.fotoUrl, leidoPorIa: false, idConfirmadoPor: this.miId,
    };
    this.bS.insert(boleta).subscribe({
      next: (b) => { gasto.idComprobante = b.idComprobante; guardarGasto(); },
      error: () => guardarGasto(),
    });
  }
}
