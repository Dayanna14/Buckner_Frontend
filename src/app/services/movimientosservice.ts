import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { MovimientoInventarioDTO } from '../models/MovimientoInventarioDTO';

// /api/movimientos-inventario (bloque 4: despensa)
@Injectable({
  providedIn: 'root',
})
export class Movimientosservice {
  private apiURL = `${environment.base}/api/movimientos-inventario`;

  constructor(private http: HttpClient) {}

  list(): Observable<MovimientoInventarioDTO[]> {
    return this.http.get<MovimientoInventarioDTO[]>(this.apiURL);
  }

  insert(obj: MovimientoInventarioDTO): Observable<MovimientoInventarioDTO> {
    return this.http.post<MovimientoInventarioDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<MovimientoInventarioDTO> {
    return this.http.get<MovimientoInventarioDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: MovimientoInventarioDTO): Observable<MovimientoInventarioDTO> {
    return this.http.put<MovimientoInventarioDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorProducto(idProducto: number): Observable<MovimientoInventarioDTO[]> {
    return this.http.get<MovimientoInventarioDTO[]>(`${this.apiURL}/producto/${idProducto}`);
  }
}
