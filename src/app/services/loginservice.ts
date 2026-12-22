import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginRequestDTO } from '../models/LoginRequestDTO';
import { LoginResponseDTO } from '../models/LoginResponseDTO';
import { RegistroDTO } from '../models/RegistroDTO';
import { CambioPasswordDTO } from '../models/CambioPasswordDTO';

@Injectable({
  providedIn: 'root',
})
export class Loginservice {
  private readonly apiURL = `${environment.base}/login`;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  constructor(private readonly http: HttpClient) {}

  login(credentials: LoginRequestDTO): Observable<LoginResponseDTO> {
    return this.http.post<LoginResponseDTO>(this.apiURL, credentials).pipe(
      tap((response) => this.guardarSesion(response))
    );
  }

  // Crear cuenta (público): POST /api/users. La cuenta nace inactiva hasta que la asistenta la active
  registrar(obj: RegistroDTO): Observable<unknown> {
    const hoy = new Date();
    const fechaIngreso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    return this.http.post(`${environment.base}/api/users`, { ...obj, fechaIngreso, enabled: false });
  }

  // La chica cambia su contraseña (también la temporal). El backend devuelve un token nuevo
  cambiarMiPassword(obj: CambioPasswordDTO): Observable<LoginResponseDTO> {
    return this.http.put<LoginResponseDTO>(`${environment.base}/api/users/mi-contrasena`, obj).pipe(
      tap((response) => this.guardarSesion(response))
    );
  }

  // Tiene una contraseña temporal que todavía no cambió
  debeCambiarPassword(): boolean {
    return this.isBrowser && this.isAuthenticated() && sessionStorage.getItem('debeCambiar') === 'true';
  }

  private guardarSesion(response: LoginResponseDTO): void {
    if (!response?.token) {
      throw new Error('La respuesta de login no contiene un token.');
    }
    if (this.isBrowser) {
      sessionStorage.setItem('token', response.token);
      sessionStorage.setItem('username', response.username ?? '');
      sessionStorage.setItem('roles', JSON.stringify(response.roles ?? []));
      sessionStorage.setItem('debeCambiar', String(response.debeCambiarPassword === true));
    }
  }

  getToken(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    const token = sessionStorage.getItem('token');
    if (!token) {
      return null;
    }
    if (this.isExpired(token)) {
      this.logout();
      return null;
    }
    return token;
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  getUsername(): string {
    if (!this.isBrowser || !this.isAuthenticated()) {
      return '';
    }
    return sessionStorage.getItem('username') ?? '';
  }

  getRoles(): string[] {
    if (!this.isBrowser || !this.isAuthenticated()) {
      return [];
    }
    const value = sessionStorage.getItem('roles');
    if (!value) {
      return [];
    }
    try {
      const roles: unknown = JSON.parse(value);
      if (Array.isArray(roles) && roles.every((role) => typeof role === 'string')) {
        return roles;
      }
    } catch {
      // si se dañó, se limpia abajo
    }
    sessionStorage.removeItem('roles');
    return [];
  }

  // Roles del backend: ADMIN, DELEGADA, USUARIA
  hasAnyRole(allowedRoles: readonly string[]): boolean {
    const normalize = (role: string) => (role.startsWith('ROLE_') ? role.slice(5) : role);
    const allowed = new Set(allowedRoles.map(normalize));
    return this.getRoles().some((role) => allowed.has(normalize(role)));
  }

  // Rol principal para armar el menú: ADMIN manda sobre DELEGADA, y DELEGADA sobre USUARIA
  rol(): 'ADMIN' | 'DELEGADA' | 'USUARIA' {
    if (this.hasAnyRole(['ADMIN'])) return 'ADMIN';
    if (this.hasAnyRole(['DELEGADA'])) return 'DELEGADA';
    return 'USUARIA';
  }

  logout(): void {
    if (this.isBrowser) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('username');
      sessionStorage.removeItem('roles');
      sessionStorage.removeItem('debeCambiar');
    }
  }

  // Revisa la fecha de vencimiento (exp) que viene dentro del token
  private isExpired(token: string): boolean {
    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) {
        return true;
      }
      const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const payload: unknown = JSON.parse(
        atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
      );
      if (payload === null || typeof payload !== 'object' || !('exp' in payload)) {
        return true;
      }
      const exp = payload.exp;
      return typeof exp !== 'number' || !Number.isFinite(exp) || exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }
}
