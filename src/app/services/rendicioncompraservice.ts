import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RendicionCompraListDTO } from '../models/RendicionCompraListDTO';
import { RendicionCompraInsertDTO } from '../models/RendicionCompraInsertDTO';

@Injectable({
  providedIn: 'root',
})
export class Rendicioncompraservice {
  private apiURL = `${environment.base}/api/rendiciones-compra`;

  constructor(private http: HttpClient) {}

  list(): Observable<RendicionCompraListDTO[]> {
    return this.http.get<RendicionCompraListDTO[]>(this.apiURL);
  }

  insert(obj: RendicionCompraInsertDTO): Observable<RendicionCompraListDTO> {
    return this.http.post<RendicionCompraListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<RendicionCompraListDTO> {
    return this.http.get<RendicionCompraListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: RendicionCompraInsertDTO): Observable<RendicionCompraListDTO> {
    return this.http.put<RendicionCompraListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  listarPorEstado(estado: string): Observable<RendicionCompraListDTO[]> {
    return this.http.get<RendicionCompraListDTO[]>(`${this.apiURL}/estado/${estado}`);
  }
}
