import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Loginservice } from '../../services/loginservice';
import { Usersservice } from '../../services/usersservice';

interface Opcion {
  texto: string;
  icono: string;
  ruta: string;
}

interface Grupo {
  titulo: string;
  opciones: Opcion[];
}

// Un solo menú para toda la app: cambia según el rol
// ADMIN → barra lateral (panel de la asistenta) · DELEGADA y USUARIA → barra de abajo (app de las chicas)
@Component({
  selector: 'app-menucomponent',
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatTooltipModule],
  templateUrl: './menucomponent.html',
  styleUrl: './menucomponent.css',
})
export class Menucomponent implements OnInit {
  private readonly auth = inject(Loginservice);
  private readonly uS = inject(Usersservice);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly esAdmin = this.auth.hasAnyRole(['ADMIN']);
  readonly esDelegada = this.auth.hasAnyRole(['DELEGADA']);
  apodo = this.auth.getUsername();

  // Panel de la asistenta (mismos grupos que el Figma)
  readonly gruposAdmin: Grupo[] = [
    { titulo: 'Casa', opciones: [
      { texto: 'Resumen', icono: 'space_dashboard', ruta: '/inicio' },
      { texto: 'Limpieza', icono: 'cleaning_services', ruta: '/limpieza' },
      { texto: 'Zonas', icono: 'place', ruta: '/zonas' },
    ] },
    { titulo: 'Cocina', opciones: [
      { texto: 'Menús', icono: 'restaurant_menu', ruta: '/menus' },
      { texto: 'Despensa', icono: 'inventory_2', ruta: '/despensa' },
    ] },
    { titulo: 'Dinero', opciones: [
      { texto: 'Compras', icono: 'shopping_cart', ruta: '/compras' },
      { texto: 'Facturas', icono: 'receipt_long', ruta: '/facturas' },
    ] },
    { titulo: 'Personas', opciones: [
      { texto: 'Chicas', icono: 'group', ruta: '/chicas' },
      { texto: 'Avisos', icono: 'campaign', ruta: '/avisos' },
    ] },
  ];

  // App de las chicas (barra de abajo del Figma)
  readonly opcionesChicas: Opcion[] = [
    { texto: 'Hoy', icono: 'home', ruta: '/inicio' },
    { texto: 'Menú', icono: 'restaurant', ruta: '/menus' },
    { texto: 'Compras', icono: 'shopping_cart', ruta: '/compras' },
    { texto: 'Limpieza', icono: 'cleaning_services', ruta: '/limpieza' },
    { texto: 'Avisos', icono: 'campaign', ruta: '/avisos' },
  ];

  ngOnInit(): void {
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
