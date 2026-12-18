import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Turnoservice } from '../../../services/turnoservice';
import { Usersservice } from '../../../services/usersservice';
import { Feriado, Feriadoservice } from '../../../services/feriadoservice';
import { Cargandocomponent } from '../../cargandocomponent/cargandocomponent';

// Roles del mes: quién hace qué (zonas, basura, compras, cocina y delegada)
@Component({
  selector: 'app-turnorolescomponent',
  imports: [Cargandocomponent, DatePipe, TitleCasePipe, RouterLink, MatIconModule],
  templateUrl: './turnorolescomponent.html',
  styleUrl: './turnorolescomponent.css',
})
export class Turnorolescomponent implements OnInit {
  miId: number = 0;
  mes = new Date();
  turnos: TurnoListDTO[] = [];
  cargando: boolean = true;
  feriados: Feriado[] = [];

  grupos = [
    { tipo: 'ZONA', titulo: 'Zonas', icono: 'cleaning_services' },
    { tipo: 'BASURA', titulo: 'Basura', icono: 'delete' },
    { tipo: 'COMPRAS', titulo: 'Compras', icono: 'shopping_cart' },
    { tipo: 'COCINA', titulo: 'Cocina', icono: 'restaurant' },
    { tipo: 'DELEGADA', titulo: 'Delegada', icono: 'workspace_premium' },
  ];

  constructor(
    private tS: Turnoservice,
    private uS: Usersservice,
    private cdr: ChangeDetectorRef,
    private fS: Feriadoservice,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: yo => { this.miId = yo.id ?? 0; this.cdr.detectChanges(); } });
    const p = (n: number) => String(n).padStart(2, '0');
    const a = this.mes.getFullYear(), m = this.mes.getMonth() + 1;
    const inicio = `${a}-${p(m)}-01`;
    const fin = `${a}-${p(m)}-${p(new Date(a, m, 0).getDate())}`;
    // Feriados de Perú de este mes (Nager.Date)
    this.fS.delMes(a, m).subscribe((l) => { this.feriados = l; this.cdr.detectChanges(); });
    this.tS.list().subscribe({
      next: data => {
        // Turnos que caen en este mes
        this.turnos = data
          .filter(t => t.fechaInicio <= fin && t.fechaFin >= inicio)
          .sort((x, y) => x.fechaInicio.localeCompare(y.fechaInicio));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  // Si quedan grupos impares, el último ocupa todo el ancho (sin huecos en computadora)
  // ¿El turno cae en la semana de hoy?
  esAhora(t: TurnoListDTO): boolean {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const hoy = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    return t.fechaInicio <= hoy && t.fechaFin >= hoy;
  }

  esUltimoSolo(tipo: string): boolean {
    const visibles = this.grupos.filter((g) => this.delTipo(g.tipo).length);
    return visibles.length % 2 === 1 && visibles[visibles.length - 1].tipo === tipo;
  }

  delTipo(tipo: string): TurnoListDTO[] {
    return this.turnos.filter(t => t.tipo === tipo);
  }

  get mios(): TurnoListDTO[] {
    return this.turnos.filter(t => t.usuarioId === this.miId);
  }

  imprimir(): void {
    window.print();
  }
}
