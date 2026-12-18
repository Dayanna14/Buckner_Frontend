import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { IngredientePlatoListDTO } from '../../../models/IngredientePlatoListDTO';
import { MenuMensualListDTO } from '../../../models/MenuMensualListDTO';
import { PlatoMenuListDTO } from '../../../models/PlatoMenuListDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Ingredienteplatoservice } from '../../../services/ingredienteplatoservice';
import { Menumensualservice } from '../../../services/menumensualservice';
import { Platomenuservice } from '../../../services/platomenuservice';
import { Turnoservice } from '../../../services/turnoservice';
import { Loginservice } from '../../../services/loginservice';
import { Cargandocomponent } from '../../cargandocomponent/cargandocomponent';

// Menú del mes: lo que se cocina cada día, por semanas, y quién cocina
@Component({
  selector: 'app-menumensualmescomponent',
  imports: [Cargandocomponent, DatePipe, RouterLink, MatIconModule],
  templateUrl: './menumensualmescomponent.html',
  styleUrl: './menumensualmescomponent.css',
})
export class Menumensualmescomponent implements OnInit {
  mes = new Date();
  menu: MenuMensualListDTO | null = null;
  dias: PlatoMenuListDTO[] = [];
  cocinas: TurnoListDTO[] = [];
  semana: number = Math.ceil(new Date().getDate() / 7);
  semanas = [1, 2, 3, 4, 5];
  abierto: number | null = null; // plato con la receta abierta
  abiertoNombre: string = '';
  receta: IngredientePlatoListDTO[] = [];
  cargando: boolean = true;

  constructor(
    private mS: Menumensualservice,
    private pmS: Platomenuservice,
    private ipS: Ingredienteplatoservice,
    private tS: Turnoservice,
    private loginService: Loginservice,
    private cdr: ChangeDetectorRef,
  ) {}

  // La delegada y la asistenta arman el menú
  get esEquipo(): boolean {
    return this.loginService.hasAnyRole(['ADMIN', 'DELEGADA']);
  }

  ngOnInit(): void {
    const primero = this.hoy().slice(0, 8) + '01';
    this.mS.buscarPorMes(primero).subscribe({
      next: m => {
        this.menu = m;
        this.pmS.listarPorMenu(m.idMenu).subscribe({
          next: data => {
            this.dias = [...data].sort((a, b) => a.fecha.localeCompare(b.fecha));
            this.cargando = false;
            this.cdr.detectChanges();
          },
        });
      },
      // 404: todavía no hay menú de este mes
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
    this.tS.list().subscribe({
      next: data => { this.cocinas = data.filter(t => t.tipo === 'COCINA'); this.cdr.detectChanges(); },
    });
  }

  get delaSemana(): PlatoMenuListDTO[] {
    return this.dias.filter(d => Math.ceil(Number(d.fecha.slice(8, 10)) / 7) === this.semana);
  }

  get deHoy(): PlatoMenuListDTO | undefined {
    return this.dias.find(d => d.fecha === this.hoy());
  }

  emoji(nombre: string): string {
    const n = nombre.toLowerCase();
    if (/pollo|gallina/.test(n)) return '🍗';
    if (/pescado|atún|atun/.test(n)) return '🐟';
    if (/lenteja|menestr|frejol|garbanzo/.test(n)) return '🥣';
    if (/tallar|fideo|pasta/.test(n)) return '🍝';
    if (/carne|lomo|res|cerdo/.test(n)) return '🥩';
    if (/sopa|caldo|chupe/.test(n)) return '🍲';
    return '🍽️';
  }

  cocina(fecha: string): string {
    return this.cocinas.find(t => t.fechaInicio <= fecha && t.fechaFin >= fecha)?.usuarioApodo ?? '—';
  }

  verReceta(d: PlatoMenuListDTO): void {
    if (this.abierto === d.idPlatoMenu) {
      this.abierto = null;
      return;
    }
    this.abierto = d.idPlatoMenu;
    this.abiertoNombre = d.platoNombre;
    this.receta = [];
    this.ipS.recetaDePlato(d.platoIdPlato).subscribe({
      next: data => { this.receta = data; this.cdr.detectChanges(); },
    });
  }

  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
