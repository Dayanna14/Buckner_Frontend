import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { SwPush } from '@angular/service-worker';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { EstadoPushDTO } from '../models/EstadoPushDTO';
import { Ui } from './uiservice';

export type EstadoAvisos = 'revisando' | 'activo' | 'apagado' | 'bloqueado' | 'instalar' | 'no-soportado';

// Cómo terminó el intento de activar, para explicarlo con palabras
export type ResultadoAvisos = 'ok' | 'bloqueado' | 'sin-permiso' | 'sin-conexion' | 'no-listo' | 'sin-servicio';
export const MENSAJE_AVISOS: Record<Exclude<ResultadoAvisos, 'ok'>, string> = {
  'bloqueado': 'Los avisos de RedBeca están bloqueados en este equipo.',
  'sin-permiso': 'Falta el permiso. Busca la campanita o el candado junto a la dirección, elige «Permitir» y toca «Activar avisos» otra vez.',
  'sin-conexion': 'No se pudo hablar con el servidor. Revisa tu internet e inténtalo otra vez.',
  'no-listo': 'La app todavía se está preparando. Ciérrala, vuelve a abrirla e inténtalo otra vez.',
  'sin-servicio': 'Este navegador no pudo activar los avisos. Prueba abriendo RedBeca en Chrome.',
};

export class TiempoAgotado extends Error {
  constructor(readonly motivo: Exclude<ResultadoAvisos, 'ok'>) { super(motivo); }
}
export function conLimite<T>(p: Promise<T>, ms: number, motivo: Exclude<ResultadoAvisos, 'ok'>): Promise<T> {
  return new Promise<T>((ok, mal) => {
    const reloj = setTimeout(() => mal(new TiempoAgotado(motivo)), ms);
    p.then(ok, mal).finally(() => clearTimeout(reloj));
  });
}
// La clave pública llega en base64url y el navegador la pide en bytes
export function aBytes(b64: string): Uint8Array<ArrayBuffer> {
  const t = atob(b64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64.length / 4) * 4, '='));
  const r = new Uint8Array(new ArrayBuffer(t.length));
  for (let i = 0; i < t.length; i++) r[i] = t.charCodeAt(i);
  return r;
}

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
  // En qué paso va, para decirlo en el botón: '' cuando no está activando
  readonly paso = signal<'' | 'permiso' | 'servidor' | 'equipo'>('');
  // Chrome puede esconder la ventana del permiso en un ícono: a los segundos se explica dónde está
  readonly ventanaEscondida = signal(false);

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

  // Tiene que llamarse desde un toque de la usuaria: así lo exigen los navegadores.
  // El permiso se pide primero, apenas toca: si antes se espera al servidor, algunos celulares ya no muestran la ventanita.
  // Cada paso tiene un tiempo máximo, para no quedarse en «Activando…» sin decir nada.
  async activar(): Promise<ResultadoAvisos> {
    this.paso.set('permiso');
    const aviso = setTimeout(() => this.ventanaEscondida.set(true), 6_000);
    try {
      const permiso = await conLimite(Notification.requestPermission(), 60_000, 'sin-permiso');
      clearTimeout(aviso);
      this.ventanaEscondida.set(false);
      if (permiso === 'denied') { this.estado.set('bloqueado'); return 'bloqueado'; }
      if (permiso !== 'granted') return 'sin-permiso';
      this.paso.set('servidor');
      const publica = await conLimite(this.clave(), 60_000, 'sin-conexion');
      this.paso.set('equipo');
      const registro = await conLimite(this.registroListo(), 20_000, 'no-listo');
      const s = await conLimite(registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(publica) }), 20_000, 'sin-servicio');
      await conLimite(this.guardar(s), 60_000, 'sin-conexion');
      this.estado.set('activo');
      this.probar().subscribe({ error: () => {} });
      return 'ok';
    } catch (e) {
      if (e instanceof HttpErrorResponse) return 'sin-conexion';
      return e instanceof TiempoAgotado ? e.motivo : 'sin-servicio';
    } finally {
      clearTimeout(aviso);
      this.ventanaEscondida.set(false);
      this.paso.set('');
    }
  }

  // El service worker puede no estar instalado todavía (la app lo registra después de abrir): aquí se asegura
  private async registroListo(): Promise<ServiceWorkerRegistration> {
    if (!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register('ngsw-worker.js');
    return navigator.serviceWorker.ready;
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
