import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ComprobanteInsertDTO } from '../../../models/ComprobanteInsertDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Usersservice } from '../../../services/usersservice';

// Subir factura: quien compró registra la boleta y cuánto vuelto devuelve
import { Subirfotocomponent } from '../../subirfotocomponent/subirfotocomponent';
import { Cloudinaryservice } from '../../../services/cloudinaryservice';
import { leerBoleta } from '../boleta-util';

@Component({
  selector: 'app-comprobantesubircomponent',
  imports: [Subirfotocomponent, CurrencyPipe, ReactiveFormsModule, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './comprobantesubircomponent.html',
  styleUrl: './comprobantesubircomponent.css',
})
export class Comprobantesubircomponent implements OnInit {
  form!: FormGroup;
  listas: ListaCompraListDTO[] = [];
  miId: number | null = null;
  guardando: boolean = false;
  // «Leer la boleta» (Tesseract.js en el navegador)
  leyendo: boolean = false;
  progreso: number = 0;
  lectura: string = '';
  lectura_ok: boolean = false;
  leidoPorIa: boolean = false;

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
      idLista: [null],
      serieNumero: ['', Validators.maxLength(26)],
      fecha: [this.hoy(), Validators.required],
      vuelto: [null, Validators.min(0)],
      total: [null, [Validators.required, Validators.min(0)]],
      fotoUrl: ['', Validators.maxLength(300)],
    });
    this.uS.yo().subscribe({ next: yo => { this.miId = yo.id; } });
    this.lS.list().subscribe({
      next: data => {
        this.listas = data.filter((l) => !l.cerrada).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
        // Si viene desde Compras (?lista=id) ya queda elegida
        const pre = Number(this.route.snapshot.queryParamMap.get('lista'));
        // Si no, la compra más reciente que ya empezó (no una lista de otra semana que viene)
        const hoy = new Date().toLocaleDateString('en-CA');
        const actual = this.listas.find((l) => l.fecha.slice(0, 10) <= hoy);
        this.form.patchValue({ idLista: pre || actual?.idLista || null });
        this.cdr.detectChanges();
      },
    });
  }

  // Lo que le dieron = total + vuelto que le sobró
  get recibido(): number | null {
    const v = this.form.value;
    return v.total !== null && v.total !== '' && v.vuelto !== null && v.vuelto !== '' ? Number(v.total) + Number(v.vuelto) : null;
  }

  // Lee la foto y llena total, fecha y serie-número. La usuaria revisa y corrige si hace falta.
  async leer(): Promise<void> {
    const url = this.form.value.fotoUrl;
    if (!url || this.leyendo) return;
    this.leyendo = true;
    this.progreso = 0;
    this.lectura = '';
    this.cdr.detectChanges();
    try {
      const r = await leerBoleta(url, (p) => { this.progreso = Math.round(p * 100); this.cdr.detectChanges(); });
      const encontrados: string[] = [];
      if (r.total !== null) { this.form.patchValue({ total: r.total }); encontrados.push('el total'); }
      if (r.fecha) { this.form.patchValue({ fecha: r.fecha }); encontrados.push('la fecha'); }
      if (r.serieNumero) { this.form.patchValue({ serieNumero: r.serieNumero }); encontrados.push('el número'); }
      this.lectura_ok = encontrados.length > 0;
      this.leidoPorIa = this.lectura_ok;
      this.lectura = this.lectura_ok
        ? `Leí ${encontrados.join(', ').replace(/, ([^,]*)$/, ' y $1')}. Revisa que esté bien antes de guardar.`
        : 'No pude leer los datos. Prueba con una foto más cerca y con buena luz, o escríbelos tú.';
    } catch (e) {
      console.warn('No se pudo leer la boleta', e);
      this.lectura_ok = false;
      this.lectura = 'No se pudo leer la foto. Escribe los datos a mano, por favor.';
    }
    this.leyendo = false;
    this.cdr.detectChanges();
  }

  registrar(): void {
    if (this.form.invalid || this.guardando || this.miId === null) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const [serie, ...resto] = String(v.serieNumero ?? '').trim().split('-');
    const dto: ComprobanteInsertDTO = {
      idComprobante: 0,
      idLista: v.idLista === null ? null : Number(v.idLista),
      idUsuario: this.miId,
      serie: serie.slice(0, 10),
      numero: resto.join('-').slice(0, 15),
      fecha: v.fecha,
      montoRecibido: this.recibido,
      total: Number(v.total),
      fotoUrl: v.fotoUrl || null,
      leidoPorIa: this.leidoPorIa,
      idConfirmadoPor: null,
      vueltoRecibido: null,
    };
    this.guardando = true;
    this.cS.insert(dto).subscribe({
      next: () => {
        this.snackBar.open('Boleta guardada. ¡Gracias!', 'Cerrar', { duration: 3000, panelClass: ['noti-exito'] });
        this.router.navigate(['/compras/semana']);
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

  // «Compra semanal · 3 ene.» en lugar de «SEMANAL · 2027-01-03»
  nombreLista(l: ListaCompraListDTO): string {
    const tipo = l.tipo === 'SEMANAL' ? 'Compra semanal' : l.tipo === 'MAKRO' ? 'Makro' : l.tipo.charAt(0) + l.tipo.slice(1).toLowerCase();
    const f = new Date(l.fecha + 'T00:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    return `${tipo} · ${f}`;
  }
}
