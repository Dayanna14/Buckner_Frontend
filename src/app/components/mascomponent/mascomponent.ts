import { Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Ayudacomponent } from '../ayudacomponent/ayudacomponent';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Menucomponent } from '../menucomponent/menucomponent';
import { Loginservice } from '../../services/loginservice';

// "Más" de la administración en tablet y celular: lo que no entra en las pestañas
// Textos de la pantalla (igual al mockup)
const TEXTOS_MAS = {
  titulo: 'Más',
  sub: 'Lo demás de la casa, en un solo lugar.',
  opciones: [
    { texto: 'Pendientes de la casa', detalle: 'Platos, cosas sin guardar y quién respondió', icono: 'local_dining', ruta: '/pendientes' },
    { texto: 'Gastos y reportes', detalle: 'Boletas, gastos del mes y Excel', icono: 'payments', ruta: '/gastos' },
    { texto: 'Consultas', detalle: 'Atrasos, rechazos, consumo y gastos por mes', icono: 'insights', ruta: '/consultas' },
    { texto: 'Configuración', detalle: 'Zonas, platos, productos y más', icono: 'settings', ruta: '/configuracion' },
    { texto: 'Mi perfil', detalle: 'Tus datos', icono: 'person', ruta: '/mi-perfil' },
    { texto: 'Cambiar mi contraseña', detalle: 'Por seguridad, cámbiala cada cierto tiempo', icono: 'lock', ruta: '/mi-contrasena' },
  ],
  salir: 'Cerrar sesión',
};

@Component({
  selector: 'app-mascomponent',
  imports: [Menucomponent, RouterLink, MatIconModule],
  templateUrl: './mascomponent.html',
  styleUrl: './mascomponent.css',
})
export class Mascomponent {
  private readonly auth = inject(Loginservice);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  readonly t = TEXTOS_MAS;

  cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  get esAdmin(): boolean {
    return this.auth.hasAnyRole(['ADMIN']);
  }

  // «¿Algo no está bien?» (en celular y tablet no hay menú lateral)
  abrirAyuda(): void {
    this.dialog.open(Ayudacomponent, { width: '560px', maxWidth: '94vw', panelClass: 'dialogo-claro', autoFocus: false });
  }
}
