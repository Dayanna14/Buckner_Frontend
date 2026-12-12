import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ComprobanteInsertDTO } from '../models/ComprobanteInsertDTO';
import { ComprobanteListDTO } from '../models/ComprobanteListDTO';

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
    return this.http.get<ComprobanteListDTO>(`${this.apiURL}/${id}`);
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
    const params = new HttpParams().set('serie', serie).set('numero', numero);
    return this.http.get<boolean>(`${this.apiURL}/existe`, { params });
  }

  // Facturas con vuelto por recibir
  vueltosPendientes(): Observable<ComprobanteListDTO[]> {
    return this.http.get<ComprobanteListDTO[]>(`${this.apiURL}/vueltos-pendientes`);
  }
}
