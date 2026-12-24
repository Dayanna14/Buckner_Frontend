import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SwPush } from '@angular/service-worker';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { EstadoPushDTO } from '../models/EstadoPushDTO';
import { Ui } from './uiservice';

export type EstadoAvisos = 'revisando' | 'activo' | 'apagado' | 'bloqueado' | 'instalar' | 'no-soportado';

// Avisos que suenan en el celular aunque RedBeca esté cerrada (Web Push, sin servicios de terceros pagados)
@Injectable({
  providedIn: 'root',
})
export class Pushservice {
  private readonly http = inject(HttpClient);
  private readonly sw = inject(SwPush);
  private readonly ui = inject(Ui);
  private apiURL = `${environment.base}/api/push`;
  readonly estado = signal<EstadoAvisos>('revisando');

  constructor() {
    // Llegó un aviso con la app abierta: se actualiza lo que falta responder
    if (this.sw.isEnabled) this.sw.messages.subscribe(() => window.dispatchEvent(new Event('rb-aviso')));
  }

  // Mira cómo está este equipo y, si ya los tenía activados, lo deja a nombre de quien inició sesión
  async revisar(): Promise<void> {
    // En iPhone los avisos solo funcionan con la app agregada a la pantalla de inicio
    if (this.ui.esIOS && !this.ui.instalada()) { this.estado.set('instalar'); return; }
    if (!this.sw.isEnabled || typeof Notification === 'undefined' || !('PushManager' in window)) { this.estado.set('no-soportado'); return; }
    if (Notification.permission === 'denied') { this.estado.set('bloqueado'); return; }
    if (Notification.permission !== 'granted') { this.estado.set('apagado'); return; }
    try {
      const s = await firstValueFrom(this.sw.subscription);
      if (!s) { this.estado.set('apagado'); return; }
      await this.conClaveActual(s);
      this.estado.set('activo');
    } catch {
      this.estado.set('apagado');
    }
  }

  // Tiene que llamarse desde un toque de la usuaria: así lo exigen los navegadores
  async activar(): Promise<boolean> {
    try {
      const publica = await this.clave();
      const s = await this.sw.requestSubscription({ serverPublicKey: publica });
      await this.guardar(s);
      this.estado.set('activo');
      await firstValueFrom(this.http.post<void>(`${this.apiURL}/prueba`, {}));
      return true;
    } catch {
      this.estado.set(typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'bloqueado' : 'apagado');
      return false;
    }
  }

  probar(): Observable<void> {
    return this.http.post<void>(`${this.apiURL}/prueba`, {});
  }

  // Quién ya los activó (delegada y administración)
  listarEstado(): Observable<EstadoPushDTO[]> {
    return this.http.get<EstadoPushDTO[]>(`${this.apiURL}/estado`);
  }

  private async clave(): Promise<string> {
    return (await firstValueFrom(this.http.get<{ publica: string }>(`${this.apiURL}/clave`))).publica;
  }

  // Si el servidor cambió de clave (por ejemplo, base reiniciada), la suscripción vieja ya no sirve: se renueva
  private async conClaveActual(s: PushSubscription): Promise<void> {
    const publica = await this.clave();
    const usada = s.options?.applicationServerKey;
    if (usada && this.aTexto(usada) !== publica) {
      await s.unsubscribe();
      s = await this.sw.requestSubscription({ serverPublicKey: publica });
    }
    await this.guardar(s);
  }

  private async guardar(s: PushSubscription): Promise<void> {
    const j = s.toJSON();
    await firstValueFrom(this.http.post<void>(`${this.apiURL}/suscripcion`, { endpoint: s.endpoint, p256dh: j.keys?.['p256dh'], auth: j.keys?.['auth'] }));
  }

  private aTexto(b: ArrayBuffer): string {
    return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
}
