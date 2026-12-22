import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { InventarioMensualDTO } from '../models/InventarioMensualDTO';

// /api/inventarios-mensuales (bloque 4: despensa)
@Injectable({
  providedIn: 'root',
})
export class Inventariosservice {
  private apiURL = `${environment.base}/api/inventarios-mensuales`;

  constructor(private http: HttpClient) {}

  list(): Observable<InventarioMensualDTO[]> {
    return this.http.get<InventarioMensualDTO[]>(this.apiURL);
  }

  insert(obj: InventarioMensualDTO): Observable<InventarioMensualDTO> {
    return this.http.post<InventarioMensualDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<InventarioMensualDTO> {
    return this.http.get<InventarioMensualDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: InventarioMensualDTO): Observable<InventarioMensualDTO> {
    return this.http.put<InventarioMensualDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorMes(mes: string): Observable<InventarioMensualDTO[]> {
    return this.http.get<InventarioMensualDTO[]>(`${this.apiURL}/mes/${mes}`);
  }
}
