import { ChangeDetectorRef, Component, DestroyRef, HostListener, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Loginservice } from '../../services/loginservice';
import { Productoservice } from '../../services/productoservice';
import { Usersservice } from '../../services/usersservice';
import { Entregasservice } from '../../services/entregasservice';

interface Opcion {
  texto: string;
  icono: string;
  ruta: string;
  emoji?: string; // panel de la asistenta: ícono como en el Figma
}

interface Grupo {
  titulo: string;
  opciones: Opcion[];
}

// Un solo menú para toda la app: cambia según el rol
// ADMIN → barra lateral (panel de la asistenta) · DELEGADA y USUARIA → barra de abajo (app de las chicas)
import { Yadycomponent } from '../yadycomponent/yadycomponent';

@Component({
  selector: 'app-menucomponent',
  imports: [Yadycomponent, RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatTooltipModule, DatePipe, FormsModule],
  templateUrl: './menucomponent.html',
  styleUrl: './menucomponent.css',
})
export class Menucomponent implements OnInit {
  private readonly auth = inject(Loginservice);
  private readonly uS = inject(Usersservice);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly pS = inject(Productoservice);
  private readonly eS = inject(Entregasservice);
  private readonly snack = inject(MatSnackBar);

  readonly hoy = new Date();
  // Numeritos al lado de cada opción (como en el Figma): por resolver en Limpieza y por acabarse en Despensa
  avisos: Record<string, number> = {};
  // Buscador de arriba: lleva a la sección que escribas
  buscar = '';

  readonly esAdmin = this.auth.hasAnyRole(['ADMIN']);
  menuAbierto = false;
  yadyAbierta = false; // panel de Yady (asistenta) // celular y tablet: la barra lateral se abre con el botón ☰
  readonly esDelegada = this.auth.hasAnyRole(['DELEGADA']);
  apodo = this.auth.getUsername();

  // Panel de la asistenta (mismos grupos que el Figma)
  readonly gruposAdmin: Grupo[] = [
    { titulo: 'Casa', opciones: [
      { texto: 'Resumen', icono: 'space_dashboard', ruta: '/inicio', emoji: '📊' },
      { texto: 'Turnos y zonas', icono: 'event_repeat', ruta: '/turnos', emoji: '🧽' },
      { texto: 'Zonas y revisión', icono: 'map', ruta: '/zonas', emoji: '📍' },
      { texto: 'Grupos y actividades', icono: 'groups', ruta: '/grupos', emoji: '👥' },
    ] },
    { titulo: 'Cocina', opciones: [
      { texto: 'Menús', icono: 'restaurant_menu', ruta: '/menus', emoji: '🍲' },
      { texto: 'Despensa', icono: 'inventory_2', ruta: '/despensa', emoji: '📦' },
    ] },
    { titulo: 'Dinero', opciones: [
      { texto: 'Compras', icono: 'shopping_cart', ruta: '/compras', emoji: '🛒' },
      { texto: 'Facturas', icono: 'receipt_long', ruta: '/facturas', emoji: '🧾' },
    ] },
    { titulo: 'Personas', opciones: [
      { texto: 'Usuarias', icono: 'group', ruta: '/chicas', emoji: '👧' },
      { texto: 'Periodos de delegada', icono: 'work', ruta: '/delegadas', emoji: '💼' },
      { texto: 'Inducción y egresos', icono: 'school', ruta: '/induccion', emoji: '🎓' },
      { texto: 'Avisos', icono: 'campaign', ruta: '/avisos', emoji: '📣' },
      { texto: 'Mi perfil', icono: 'person', ruta: '/mi-perfil', emoji: '👤' },
    ] },
  ];

  // Chica y delegada en computadora: mismo armazón que la asistenta, solo con lo que ellas pueden ver y hacer
  readonly gruposChica: Grupo[] = [
    { titulo: 'Mi día', opciones: [
      { texto: 'Hoy', icono: 'home', ruta: '/inicio', emoji: '🏠' },
      { texto: 'Avisos', icono: 'campaign', ruta: '/avisos/ver', emoji: '📣' },
      { texto: 'Mi perfil', icono: 'person', ruta: '/mi-perfil', emoji: '👤' },
    ] },
    { titulo: 'Limpieza', opciones: [
      { texto: 'Mis turnos', icono: 'calendar_month', ruta: '/limpieza/mis-turnos', emoji: '📅' },
      { texto: 'Mi limpieza', icono: 'cleaning_services', ruta: '/limpieza/mi-limpieza', emoji: '🧽' },
      { texto: 'Revisar entrega', icono: 'rate_review', ruta: '/limpieza/revisar', emoji: '✅' },
      { texto: 'Mi historial', icono: 'history', ruta: '/limpieza/historial', emoji: '🕘' },
    ] },
    { titulo: 'Cocina', opciones: [
      { texto: 'Menú del mes', icono: 'restaurant', ruta: '/menus/mes', emoji: '🍲' },
      { texto: 'Despensa', icono: 'inventory_2', ruta: '/despensa/estado', emoji: '📦' },
    ] },
    { titulo: 'Dinero', opciones: [
      { texto: 'Compras', icono: 'shopping_cart', ruta: '/compras/semana', emoji: '🛒' },
      { texto: 'Subir factura', icono: 'receipt_long', ruta: '/facturas/subir', emoji: '🧾' },
    ] },
  ];
  // Solo la delegada: lo que ella organiza
  readonly grupoDelegada: Grupo = { titulo: 'Delegada', opciones: [
    { texto: 'Cambios de turno', icono: 'swap_horiz', ruta: '/limpieza/cambios', emoji: '🔁' },
    { texto: 'Armar menú', icono: 'edit_calendar', ruta: '/menus/listar', emoji: '🗓️' },
    { texto: 'Platos', icono: 'restaurant_menu', ruta: '/platos', emoji: '🍳' },
    { texto: 'Listas de compra', icono: 'checklist', ruta: '/compras/listar', emoji: '📝' },
    { texto: 'Publicar aviso', icono: 'campaign', ruta: '/avisos/insertar', emoji: '✍️' },
  ] };

  get grupos(): Grupo[] {
    if (this.esAdmin) return this.gruposAdmin;
    return this.esDelegada ? [...this.gruposChica, this.grupoDelegada] : this.gruposChica;
  }

  // App de las chicas (barra de abajo del Figma)
  readonly opcionesChicas: Opcion[] = [
    { texto: 'Hoy', icono: 'home', ruta: '/inicio' },
    { texto: 'Menú', icono: 'restaurant', ruta: '/menus' },
    { texto: 'Compras', icono: 'shopping_cart', ruta: '/compras' },
    { texto: 'Limpieza', icono: 'cleaning_services', ruta: '/limpieza' },
    { texto: 'Avisos', icono: 'campaign', ruta: '/avisos' },
  ];

  get totalAvisos(): number {
    return Object.values(this.avisos).reduce((a, b) => a + b, 0);
  }

  // Palabras parecidas para que el buscador entienda más formas de pedir lo mismo
  private alias: Record<string, string> = {
    '/inicio': 'inicio hoy casa principal resumen',
    '/avisos/ver': 'avisos noticias mensajes anuncios',
    '/limpieza/mi-limpieza': 'mi zona limpiar limpieza checklist entregar foto evidencia',
    '/limpieza/revisar': 'revisar recibir aceptar zona compañera entrega',
    '/limpieza/mis-turnos': 'roles turnos calendario mes basura compras cocina',
    '/limpieza/historial': 'historial entregas aceptada observada',
    '/limpieza/cambios': 'cambio turno reemplazo excepcion permiso viaje salud',
    '/turnos': 'turnos rotacion limpieza basura compras entregas',
    '/zonas': 'zonas checklist items revision compatibilidad',
    '/grupos': 'grupos participacion actividades',
    '/menus/mes': 'menu comida almuerzo receta cocinar plato',
    '/despensa/estado': 'despensa se acabo queda poco productos escanear codigo',
    '/compras/semana': 'compras lista mercado comprar',
    '/facturas/subir': 'factura boleta comprobante vuelto foto gasto',
    '/yady': 'yady ia ayuda asistente preguntar',
  };

  seleccion = 0;

  private normal(s: string): string {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  get resultados(): Opcion[] {
    const q = this.normal(this.buscar.trim());
    if (!q) return [];
    const todas = this.grupos.flatMap((g) => g.opciones);
    const extra: Opcion[] = !this.esAdmin
      ? [{ texto: 'Preguntarle a Yady', icono: 'auto_awesome', ruta: '/yady' }]
      : [
          { texto: 'Nueva usuaria', icono: 'person_add', ruta: '/chicas/usuarias?nuevo=1' },
          { texto: 'Buscar usuaria', icono: 'person_search', ruta: '/chicas/usuarias' },
          { texto: 'Platos', icono: 'restaurant', ruta: '/platos' },
          { texto: 'Buscar producto', icono: 'qr_code_scanner', ruta: '/despensa/buscar' },
          { texto: 'Nuevo aviso', icono: 'campaign', ruta: '/avisos/insertar' },
          { texto: 'Entregas por resolver', icono: 'gavel', ruta: '/turnos/entregas' },
        ];
    const vistos = new Set<string>();
    return [...todas, ...extra]
      .filter((o) => this.normal(o.texto + ' ' + (this.alias[o.ruta] ?? '')).includes(q))
      .filter((o) => !vistos.has(o.ruta) && !!vistos.add(o.ruta))
      .slice(0, 6);
  }

  // Flechas para moverse, Enter para abrir, Esc para cerrar
  teclaBuscador(e: KeyboardEvent): void {
    const n = this.resultados.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); this.seleccion = (this.seleccion + 1) % n; }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); this.seleccion = (this.seleccion - 1 + n) % n; }
    else if (e.key === 'Enter' && n) { this.ir(this.resultados[Math.min(this.seleccion, n - 1)]); }
    else if (e.key === 'Escape') { this.buscar = ''; (e.target as HTMLInputElement).blur(); }
    else { this.seleccion = 0; }
  }

  // Ctrl+K (o "/") pone el cursor en el buscador desde cualquier pantalla
  @HostListener('document:keydown', ['$event'])
  atajoBuscar(e: KeyboardEvent): void {
    const escribiendo = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? '');
    if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !escribiendo)) {
      const caja = Array.from(document.querySelectorAll<HTMLInputElement>('.buscador input')).find((i) => i.offsetParent !== null);
      if (caja) { e.preventDefault(); caja.focus(); }
    }
  }

  ir(o: Opcion): void {
    this.buscar = '';
    this.seleccion = 0;
    void this.router.navigateByUrl(o.ruta);
  }

  copiarLink(): void {
    void navigator.clipboard.writeText(window.location.origin).then(() =>
      this.snack.open('Link copiado. Compártelo con las chicas ✦', 'OK', { duration: 3000 }),
    );
  }

  ngOnInit(): void {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.contarPorRevisar());
    if (this.esAdmin) {
      // Entregas de limpieza esperando revisión o corrección
      this.eS.list().subscribe({
        next: (l) => { this.avisos['/turnos'] = l.filter((e) => ['PENDIENTE', 'EN_REVISION', 'OBSERVADA'].includes(e.estadoRevision)).length; this.cdr.detectChanges(); },
        error: () => {},
      });
      this.pS.porAcabarse().subscribe({
        next: (p) => { this.avisos['/despensa'] = p.length; this.cdr.detectChanges(); },
        error: () => {},
      });
    }
    // Trae el apodo de quien inició sesión ("Ana" en vez de su usuario)
    this.uS.yo().subscribe({
      next: (yo) => {
        this.apodo = yo.apodo || this.apodo;
        this.cdr.detectChanges();
        // Entregas que me toca revisar (numerito de "Revisar entrega"); se vuelve a contar al cambiar de pantalla
        if (!this.esAdmin) {
          this.yoId = yo.id;
          this.contarPorRevisar();
        }
      },
      error: () => {},
    });
  }

  private yoId: number | null = null;
  private contarPorRevisar(): void {
    if (this.yoId == null) return;
    this.eS.list().subscribe({
      next: (l) => {
        this.avisos['/limpieza/revisar'] = l.filter((e) => e.idRevisora === this.yoId && (['PENDIENTE', 'EN_REVISION'].includes(e.estadoRevision)
          || (e.estadoRevision === 'OBSERVADA' && !!e.fechaRevision && (e.fechaEntrega ?? '') > e.fechaRevision))).length;
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  get inicial(): string {
    return (this.apodo || '?').charAt(0).toUpperCase();
  }

  get rolTexto(): string {
    if (this.esAdmin) return 'Asistenta';
    if (this.esDelegada) return 'Delegada';
    return 'Usuaria';
  }

  cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
