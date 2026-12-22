import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ComprobanteInsertDTO } from '../models/ComprobanteInsertDTO';
import { ComprobanteListDTO } from '../models/ComprobanteListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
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
