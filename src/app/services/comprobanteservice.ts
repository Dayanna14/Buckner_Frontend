import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ComprobanteInsertDTO } from '../models/ComprobanteInsertDTO';
import { ComprobanteListDTO } from '../models/ComprobanteListDTO';
import { ComprobanteRepetidoDTO, GastoRegistradoDTO, ProveedorDTO, RegistroGastoDTO } from '../models/RegistroGastoDTO';

import { campo, filtrar, unoDe } from './consultas-util';
@Injectable({
  providedIn: 'root',
})
export class Comprobanteservice {
  private apiURL = `${environment.base}/api/comprobantes`;

  constructor(private http: HttpClient) {}

  list(): Observable<ComprobanteListDTO[]> {
    return this.http.get<ComprobanteListDTO[]>(this.apiURL);
  }

  insert(obj: ComprobanteInsertDTO): Observable<ComprobanteListDTO> {
    return this.http.post<ComprobanteListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ComprobanteListDTO> {
    return unoDe(this.list(), 'idComprobante', id);
  }

  update(obj: ComprobanteInsertDTO): Observable<ComprobanteListDTO> {
    return this.http.put<ComprobanteListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== La foto crea el gasto =====

  registrarGasto(obj: RegistroGastoDTO): Observable<GastoRegistradoDTO> {
    return this.http.post<GastoRegistradoDTO>(`${this.apiURL}/gasto`, obj);
  }

  // Lo último que subió quien inició sesión
  listarMios(): Observable<ComprobanteListDTO[]> {
    return this.http.get<ComprobanteListDTO[]>(`${this.apiURL}/mios`);
  }

  // El número que sigue en el talonario de Buckner
  siguienteRecibo(): Observable<string> {
    return this.http.get<{ numero: string }>(`${this.apiURL}/siguiente-recibo`).pipe(map((r) => r.numero));
  }

  // La administración pide otra foto a quien lo subió
  pedirFoto(id: number): Observable<void> {
    return this.http.put<void>(`${this.apiURL}/${id}/pedir-foto`, null);
  }

  cambiarFoto(id: number, fotoUrl: string): Observable<void> {
    return this.http.put<void>(`${this.apiURL}/${id}/foto`, { fotoUrl });
  }

  // La factura tiene otro nombre, pero se deja así
  nombreRevisado(id: number): Observable<void> {
    return this.http.put<void>(`${this.apiURL}/${id}/nombre-revisado`, null);
  }

  // Quién ya subió este comprobante; null si es nuevo
  buscarRepetido(tipo: string, serie: string, numero: string, ruc: string | null): Observable<ComprobanteRepetidoDTO | null> {
    const params: Record<string, string> = { tipo, serie, numero, ...(ruc ? { ruc } : {}) };
    return this.http.get<ComprobanteRepetidoDTO | null>(`${this.apiURL}/repetido`, { params });
  }

  // La tienda de ese RUC, si ya se conoce
  buscarTienda(ruc: string): Observable<ProveedorDTO> {
    return this.http.get<ProveedorDTO>(`${environment.base}/api/proveedores/ruc/${ruc}`);
  }

  // ===== Consultas propias =====

  // Evita subir dos veces la misma factura
  existeFactura(serie: string, numero: string): Observable<boolean> {
    return this.list().pipe(map((l) => l.some((c) => String(campo(c, 'serie')).trim().toUpperCase() === serie.trim().toUpperCase() && String(campo(c, 'numero')).trim() === numero.trim())));
  }

  // Facturas con vuelto por recibir
  vueltosPendientes(): Observable<ComprobanteListDTO[]> {
    // Pagó con más de lo que costó y todavía no registra el vuelto
    return filtrar(this.list(), (c) => {
      const recibido = campo(c, 'montoRecibido');
      return recibido != null && Number(recibido) > Number(campo(c, 'total') ?? 0) && campo(c, 'vueltoRecibido') == null;
    });
  }
}
