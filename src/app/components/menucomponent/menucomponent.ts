import { ChangeDetectorRef, Component, HostListener, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Loginservice } from '../../services/loginservice';
import { Reporteservice } from '../../services/reporteservice';
import { Productoservice } from '../../services/productoservice';
import { Usersservice } from '../../services/usersservice';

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
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rS = inject(Reporteservice);
  private readonly pS = inject(Productoservice);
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
      { texto: 'Limpieza', icono: 'cleaning_services', ruta: '/limpieza', emoji: '🧽' },
      { texto: 'Zonas', icono: 'place', ruta: '/zonas', emoji: '📍' },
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
      { texto: 'Mi zona', icono: 'cleaning_services', ruta: '/limpieza/mi-zona', emoji: '🧽' },
      { texto: 'Revisar', icono: 'fact_check', ruta: '/limpieza/por-recibir', emoji: '✅' },
      { texto: 'Roles del mes', icono: 'event', ruta: '/limpieza/roles', emoji: '📅' },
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
    '/limpieza/mi-zona': 'mi zona limpiar limpieza checklist entregar foto',
    '/limpieza/por-recibir': 'revisar recibir aceptar zona compañera',
    '/limpieza/roles': 'roles turnos calendario mes quien imprimir',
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
          { texto: 'Entregas por resolver', icono: 'gavel', ruta: '/limpieza/entregas' },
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
    if (this.esAdmin) {
      this.rS.desacuerdosLimpieza().subscribe({
        next: (d) => { this.avisos['/limpieza'] = d.length; this.cdr.detectChanges(); },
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
