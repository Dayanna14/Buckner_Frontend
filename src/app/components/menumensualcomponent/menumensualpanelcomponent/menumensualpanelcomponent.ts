import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MenuMensualListDTO } from '../../../models/MenuMensualListDTO';
import { MenuMensualInsertDTO } from '../../../models/MenuMensualInsertDTO';
import { PlatoMenuListDTO } from '../../../models/PlatoMenuListDTO';
import { PlatoListDTO } from '../../../models/PlatoListDTO';
import { IngredientePlatoListDTO } from '../../../models/IngredientePlatoListDTO';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Menumensualservice } from '../../../services/menumensualservice';
import { Platomenuservice } from '../../../services/platomenuservice';
import { Platoservice } from '../../../services/platoservice';
import { Ingredienteplatoservice } from '../../../services/ingredienteplatoservice';
import { Productoservice } from '../../../services/productoservice';
import { Turnoservice } from '../../../services/turnoservice';
import { Usersservice } from '../../../services/usersservice';
import { Feriadoservice } from '../../../services/feriadoservice';
import { Whatsappservice } from '../../../services/whatsappservice';

interface Dia {
  fecha: Date;
  iso: string;
  plato: PlatoMenuListDTO | undefined;
  proteina: string;
  cocina: string; // quién cocina ese día
}

interface Necesita {
  nombre: string;
  unidad: string;
  cantidad: number;
  hay: number; // % que ya hay en la despensa
}

// Menú del mes de la asistenta (igual al Figma). La tabla del CRUD sigue en /menus/listar.
@Component({
  selector: 'app-menumensualpanelcomponent',
  imports: [DatePipe, TitleCasePipe, UpperCasePipe, RouterLink, MatSnackBarModule],
  templateUrl: './menumensualpanelcomponent.html',
  styleUrl: './menumensualpanelcomponent.css',
})
export class Menumensualpanelcomponent implements OnInit {
  cargando: boolean = true;
  hoy: string = this.iso(new Date());
  mes: Date = new Date();
  menu: MenuMensualListDTO | undefined;
  platosMenu: PlatoMenuListDTO[] = [];
  platos: PlatoListDTO[] = [];
  ingredientes: IngredientePlatoListDTO[] = [];
  productos: ProductoListDTO[] = [];
  turnos: TurnoListDTO[] = [];
  personas: number = 1;
  semanas: Date[] = []; // lunes de cada semana del mes
  semana: number = 0;
  feriados = new Map<string, string>(); // AAAA-MM-DD → nombre del feriado

  constructor(
    private mS: Menumensualservice,
    private pmS: Platomenuservice,
    private pS: Platoservice,
    private iS: Ingredienteplatoservice,
    private prS: Productoservice,
    private tS: Turnoservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private fS: Feriadoservice,
    private wS: Whatsappservice,
  ) {}

  ngOnInit(): void {
    const hoy = new Date();
    this.mes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    // Lunes de cada semana que toca este mes
    const primero = new Date(this.mes);
    primero.setDate(primero.getDate() - ((primero.getDay() + 6) % 7));
    const ultimo = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
    for (const d = new Date(primero); d <= ultimo; d.setDate(d.getDate() + 7)) {
      this.semanas.push(new Date(d));
    }
    this.semana = Math.max(0, this.semanas.findIndex((l) => {
      const fin = new Date(l); fin.setDate(l.getDate() + 6);
      return hoy >= l && hoy <= new Date(fin.getFullYear(), fin.getMonth(), fin.getDate(), 23, 59);
    }));
    this.cargar();
    // Feriados de Perú (Nager.Date) del año, por si la semana cruza de mes
    this.fS.delAnio(hoy.getFullYear()).subscribe((l) => {
      l.forEach((f) => this.feriados.set(f.fecha, f.nombre));
      this.cdr.detectChanges();
    });
  }

  // Enviar el menú de la semana al grupo de WhatsApp de la casa
  enviarGrupo(): void {
    const lineas = this.dias.map((d) => {
      const dia = new DatePipe('es-PE').transform(d.fecha, 'EEEE d')!;
      const f = this.feriados.get(d.iso);
      return `• ${dia.charAt(0).toUpperCase() + dia.slice(1)}: ${d.plato?.platoNombre ?? '—'}${d.cocina ? ' (cocina ' + d.cocina + ')' : ''}${f ? ' 🎉 ' + f : ''}`;
    });
    this.wS.enviar(`🍽️ *Menú de la semana ${this.semana + 1}*\n\n${lineas.join('\n')}\n\n— RedBeca`);
  }

  cargar(): void {
    const mesIso = this.iso(this.mes);
    forkJoin({
      menus: this.mS.list(),
      platos: this.pS.list(),
      ingredientes: this.iS.list(),
      productos: this.prS.list(),
      turnos: this.tS.list(),
      activas: this.uS.listarActivas(),
    }).subscribe({
      next: (r) => {
        this.menu = r.menus.find((m) => m.mes.slice(0, 7) === mesIso.slice(0, 7));
        this.platos = r.platos.filter((p) => p.activo);
        this.ingredientes = r.ingredientes;
        this.productos = r.productos;
        this.turnos = r.turnos;
        this.personas = Math.max(1, r.activas.filter((u) => !u.roles.includes('ADMIN') || u.roles.length > 1).length);
        (this.menu ? this.pmS.listarPorMenu(this.menu.idMenu) : of([] as PlatoMenuListDTO[])).subscribe({
          next: (pm) => {
            this.platosMenu = pm;
            this.cargando = false;
            this.cdr.detectChanges();
          },
          error: () => { this.cargando = false; this.cdr.detectChanges(); },
        });
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar el menú', 'error');
      },
    });
  }

  // Los 7 días de la semana elegida
  get dias(): Dia[] {
    const lunes = this.semanas[this.semana];
    if (!lunes) return [];
    return Array.from({ length: 7 }, (_, i) => {
      const fecha = new Date(lunes);
      fecha.setDate(lunes.getDate() + i);
      const iso = this.iso(fecha);
      const plato = this.platosMenu.find((p) => p.fecha === iso);
      const proteina = this.platos.find((p) => p.idPlato === plato?.platoIdPlato)?.tipoProteina ?? '';
      const cocina = this.turnos.find((t) => t.tipo === 'COCINA' && t.fechaInicio <= iso && t.fechaFin >= iso)?.usuarioApodo ?? '';
      return { fecha, iso, plato, proteina, cocina };
    });
  }

  // Platos guardados: primero los de esta semana
  get guardados(): PlatoListDTO[] {
    const semana = new Set(this.dias.map((d) => d.plato?.platoIdPlato));
    return [...this.platos].sort((a, b) => Number(semana.has(b.idPlato)) - Number(semana.has(a.idPlato))).slice(0, 4);
  }

  ingredientesDe(idPlato: number): string[] {
    return this.ingredientes.filter((i) => i.platoIdPlato === idPlato).map((i) => i.productoNombre);
  }

  // Lo que se necesita para cocinar los platos de la semana (receta × chicas)
  get necesita(): Necesita[] {
    const total = new Map<number, Necesita>();
    for (const d of this.dias) {
      if (!d.plato) continue;
      for (const ing of this.ingredientes.filter((i) => i.platoIdPlato === d.plato!.platoIdPlato)) {
        const n = total.get(ing.productoIdProducto) ?? { nombre: ing.productoNombre, unidad: ing.productoUnidad, cantidad: 0, hay: 0 };
        n.cantidad += ing.cantidadPorPersona * this.personas;
        total.set(ing.productoIdProducto, n);
      }
    }
    return [...total.entries()]
      .map(([id, n]) => {
        const stock = this.productos.find((p) => p.idProducto === id)?.stockEstimado ?? 0;
        n.cantidad = Math.round(n.cantidad * 10) / 10;
        n.hay = n.cantidad ? Math.min(100, Math.round((stock * 100) / n.cantidad)) : 100;
        return n;
      })
      .sort((a, b) => a.hay - b.hay || b.cantidad - a.cantidad)
      .slice(0, 5);
  }

  publicar(): void {
    if (!this.menu) return;
    const dto: MenuMensualInsertDTO = {
      idMenu: this.menu.idMenu,
      mes: this.menu.mes,
      delegadaId: this.menu.delegadaId,
      fechaPublicacion: this.hoy,
      publicadoAutomatico: false,
    };
    this.mS.update(dto).subscribe({
      next: () => { this.notificar('Menú publicado ✦ Las chicas ya lo ven', 'exito'); this.cargar(); },
      error: (err) => this.notificar(err?.error?.message ?? 'No se pudo publicar', 'error'),
    });
  }

  emoji(proteina: string): string {
    const p = proteina.toLowerCase();
    if (p.includes('pollo')) return '🍗';
    if (p.includes('carne') || p.includes('res') || p.includes('cerdo')) return '🍝';
    if (p.includes('pescado')) return '🐟';
    if (p.includes('menestra')) return '🥣';
    if (p.includes('sopa')) return '🍲';
    return '🍽️';
  }

  // Color de la rayita y del chip según la proteína
  color(proteina: string): string {
    const p = proteina.toLowerCase();
    if (p.includes('pollo')) return 'dur';
    if (p.includes('menestra')) return 'aviso';
    if (p.includes('pescado')) return 'info';
    if (p.includes('carne') || p.includes('res') || p.includes('cerdo')) return 'mal';
    if (p.includes('sopa')) return 'ok';
    return 'lav';
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private iso(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
