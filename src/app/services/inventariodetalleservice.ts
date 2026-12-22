import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { InventarioDetalleDTO } from '../models/InventarioDetalleDTO';

// /api/inventarios-detalle (bloque 4: despensa)
@Injectable({
  providedIn: 'root',
})
export class Inventariodetalleservice {
  private apiURL = `${environment.base}/api/inventarios-detalle`;

  constructor(private http: HttpClient) {}

  list(): Observable<InventarioDetalleDTO[]> {
    return this.http.get<InventarioDetalleDTO[]>(this.apiURL);
  }

  insert(obj: InventarioDetalleDTO): Observable<InventarioDetalleDTO> {
    return this.http.post<InventarioDetalleDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<InventarioDetalleDTO> {
    return this.http.get<InventarioDetalleDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: InventarioDetalleDTO): Observable<InventarioDetalleDTO> {
    return this.http.put<InventarioDetalleDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorInventario(idInventario: number): Observable<InventarioDetalleDTO[]> {
    return this.http.get<InventarioDetalleDTO[]>(`${this.apiURL}/inventario/${idInventario}`);
  }
}
