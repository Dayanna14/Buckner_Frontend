import { Component, DestroyRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { Ayudacomponent } from '../ayudacomponent/ayudacomponent';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Loginservice } from '../../services/loginservice';
import { Productosservice } from '../../services/productosservice';
import { Menussemanalesservice } from '../../services/menussemanalesservice';
import { porAgotarse } from '../cocina/cocina-util';
import { Usersservice } from '../../services/usersservice';
import { Entregasservice } from '../../services/entregasservice';
import { Obligatorioscomponent } from '../obligatorioscomponent/obligatorioscomponent';
import { Pendientesservice } from '../../services/pendientesservice';
import { Pushservice } from '../../services/pushservice';
import { Yadycomponent } from '../yadycomponent/yadycomponent';

interface Opcion {
  texto: string;
  icono: string;
  ruta: string;
  // La opción se marca activa en cualquier pantalla que empiece con una de estas rutas
  activa: string[];
}

type Rol = 'ADMIN' | 'DELEGADA' | 'USUARIA';

const DELEGADA_RUTAS = ['/avisos/listar', '/avisos/insertar', '/avisos/editar', '/cocina/armar', '/cocina/platos', '/despensa/inventario', '/despensa/productos', '/despensa/movimientos'];

// Esqueleto de la app (igual al mockup de Figma):
// laptop → menú lateral · tablet y celular → barra de arriba + pestañas abajo.
// Cada rol ve solo sus opciones.
// Textos de la pantalla (igual al mockup)
const TEXTOS_MENU = {
  marca: { red: 'Red', beca: 'Beca' },
  rol: { ADMIN: 'ADMINISTRACIÓN', DELEGADA: 'DELEGADA', USUARIA: 'USUARIA' },
  seccionDelegada: 'DELEGADA',
  ayuda: {
    titulo: '¿Algo no está bien?',
    USUARIA: 'Arréglalo tú o avísale a la delegada.',
    DELEGADA: 'Arréglalo tú o avísale a la administración.',
  },
  miPerfil: 'Mi perfil',
  salir: 'Cerrar sesión',
  avisos: 'Avisos',
  yady: 'Pregúntale a Yady',
};

@Component({
  selector: 'app-menucomponent',
  imports: [Obligatorioscomponent, Yadycomponent, RouterLink, MatIconModule, MatTooltipModule],
  templateUrl: './menucomponent.html',
  styleUrl: './menucomponent.css',
})
export class Menucomponent implements OnInit {
  private readonly auth = inject(Loginservice);
  private readonly uS = inject(Usersservice);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly pS = inject(Productosservice);
  private readonly mS = inject(Menussemanalesservice);
  private readonly eS = inject(Entregasservice);
  private readonly peS = inject(Pendientesservice);
  private readonly pushS = inject(Pushservice);

  readonly t = TEXTOS_MENU;
  readonly rol: Rol = this.auth.rol();
  readonly esAdmin = this.rol === 'ADMIN';
  readonly esDelegada = this.rol === 'DELEGADA';
  // Signals: el nombre real («Rocío») y los numeritos llegan del backend después de pintar el menú
  apodo = signal(this.auth.getUsername());
  url = signal(this.router.url);
  yadyAbierta = false;
  // Numeritos al lado de cada opción, por ruta
  contador = signal<Record<string, number>>({});
  yoId = signal<number | null>(null);

  // ----- Menú lateral (laptop) -----
  private readonly chica: Opcion[] = [
    { texto: 'Inicio', icono: 'home', ruta: '/inicio', activa: ['/inicio'] },
    { texto: 'Mi limpieza', icono: 'cleaning_services', ruta: '/limpieza/mi-limpieza', activa: ['/limpieza'] },
    { texto: 'Compras', icono: 'shopping_cart', ruta: '/compras', activa: ['/compras', '/facturas'] },
    { texto: 'Menú', icono: 'restaurant', ruta: '/cocina/menu', activa: ['/cocina/menu', '/despensa/reportar'] },
    { texto: 'Pendientes', icono: 'local_dining', ruta: '/pendientes', activa: ['/pendientes'] },
    { texto: 'Avisos', icono: 'notifications', ruta: '/avisos', activa: ['/avisos/ver'] },
  ];
  private readonly delegada: Opcion[] = [
    { texto: 'Menú y despensa', icono: 'kitchen', ruta: '/cocina/armar', activa: DELEGADA_RUTAS.slice(3) },
    { texto: 'Avisos y turnos', icono: 'campaign', ruta: '/avisos/listar', activa: DELEGADA_RUTAS.slice(0, 3) },
  ];
  private readonly admin: Opcion[] = [
    { texto: 'Panel', icono: 'space_dashboard', ruta: '/inicio', activa: ['/inicio', '/avisos'] },
    { texto: 'Usuarias', icono: 'group', ruta: '/chicas', activa: ['/chicas', '/delegadas', '/induccion'] },
    { texto: 'Limpieza', icono: 'cleaning_services', ruta: '/turnos', activa: ['/turnos', '/grupos'] },
    { texto: 'Pendientes', icono: 'local_dining', ruta: '/pendientes', activa: ['/pendientes'] },
    { texto: 'Cocina y compras', icono: 'restaurant', ruta: '/cocina', activa: ['/cocina', '/despensa', '/compras'] },
    { texto: 'Gastos y reportes', icono: 'payments', ruta: '/gastos', activa: ['/gastos', '/facturas'] },
    { texto: 'Consultas', icono: 'insights', ruta: '/consultas', activa: ['/consultas'] },
    { texto: 'Configuración', icono: 'settings', ruta: '/configuracion', activa: ['/configuracion', '/zonas'] },
  ];

  get principales(): Opcion[] {
    return this.esAdmin ? this.admin : this.chica;
  }
  get deDelegada(): Opcion[] {
    return this.esDelegada ? this.delegada : [];
  }

  // ----- Pestañas de abajo (tablet y celular) -----
  get pestanas(): Opcion[] {
    if (this.esAdmin) {
      return [
        ...this.admin.slice(0, 3),
        { texto: 'Cocina', icono: 'restaurant', ruta: '/cocina', activa: ['/cocina', '/despensa', '/compras'] },
        { texto: 'Más', icono: 'more_horiz', ruta: '/mas', activa: ['/mas', '/pendientes', '/gastos', '/facturas', '/consultas', '/configuracion', '/zonas', '/mi-perfil', '/mi-contrasena'] },
      ];
    }
    const base: Opcion[] = [
      this.chica[0],
      { ...this.chica[1], texto: 'Limpieza' },
      this.chica[2],
      this.chica[3],
    ];
    return this.esDelegada
      ? [...base, { texto: 'Delegada', icono: 'campaign', ruta: '/avisos/listar', activa: DELEGADA_RUTAS }]
      : [...base, { texto: 'Avisos', icono: 'notifications', ruta: '/avisos', activa: ['/avisos'] }];
  }

  esActiva(o: Opcion): boolean {
    const u = this.url().split('?')[0];
    return o.activa.some((r) => u === r || u.startsWith(r + '/'));
  }

  get rolTexto(): string {
    return this.t.rol[this.rol];
  }
  iniciales = computed(() => {
    const partes = (this.apodo() || '?').trim().split(/\s+/);
    return ((partes[0]?.[0] ?? '?') + (partes[1]?.[0] ?? partes[0]?.[1] ?? '')).toUpperCase();
  });
  hayPendientes = computed(() => Object.values(this.contador()).some((n) => n > 0));
  get rutaCampana(): string {
    return this.esAdmin ? '/inicio' : '/avisos';
  }
  get rutaAvatar(): string {
    return this.esAdmin ? '/mas' : '/mi-perfil';
  }

  ngOnInit(): void {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => {
        this.url.set((e as NavigationEnd).urlAfterRedirects);
        this.contar();
      });
    this.uS.yo().subscribe({
      next: (yo) => {
        if (yo.apodo) this.apodo.set(yo.apodo);
        this.yoId.set(yo.id ?? null);
        void this.pushS.revisar();
        this.contar();
      },
      error: () => {},
    });
  }

  // Las pantallas avisan con este evento cuando algo cambió sin salir de ellas
  @HostListener('window:rb-contar')
  contar(): void {
    if (this.esAdmin) {
      this.eS.list().subscribe({
        next: (l) => this.poner('/turnos', l.filter((e) => ['PENDIENTE', 'EN_REVISION', 'OBSERVADA'].includes(e.estadoRevision) || (e.estadoRevision === 'RECHAZADA' && !e.decisionAdmin)).length),
        error: () => {},
      });
      this.mS.list().subscribe({
        next: (l) => this.poner('/cocina', l.filter((m) => m.estado === 'PROPUESTO').length),
        error: () => {},
      });
      return;
    }
    if (this.esDelegada) {
      this.pS.list().subscribe({
        next: (l) => this.poner('/cocina/armar', l.filter((p) => p.activo && (p.stockMinimo != null || !!p.consumoDiario) && porAgotarse(p)).length),
        error: () => {},
      });
    }
    if (this.yoId() == null) return;
    // Pendientes de la casa que me tocan a mí
    this.peS.listarAbiertos().subscribe({
      next: (l) => this.poner('/pendientes', l.filter((p) => p.idResponsable === this.yoId()).length),
      error: () => {},
    });
    // Entregas de limpieza que me toca revisar
    this.eS.list().subscribe({
      next: (l) => this.poner('/limpieza/mi-limpieza', l.filter((e) => e.idRevisora === this.yoId() && ['PENDIENTE', 'EN_REVISION'].includes(e.estadoRevision)).length),
      error: () => {},
    });
  }

  private poner(ruta: string, n: number): void {
    this.contador.update((c) => ({ ...c, [ruta]: n }));
  }

  abrirYady(): void {
    // En laptop se abre al costado; en tablet y celular, a pantalla completa
    if (window.matchMedia('(min-width: 1024px)').matches) this.yadyAbierta = !this.yadyAbierta;
    else void this.router.navigateByUrl('/yady');
  }

  cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  // «¿Algo no está bien?» se abre encima de la pantalla, como en el mockup
  abrirAyuda(): void {
    this.dialog.open(Ayudacomponent, { width: '560px', maxWidth: '94vw', panelClass: 'dialogo-claro', autoFocus: false });
  }
}
