import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { GastoInsertDTO } from '../models/GastoInsertDTO';
import { GastoListDTO } from '../models/GastoListDTO';

@Injectable({
  providedIn: 'root',
})
export class Gastoservice {
  private apiURL = `${environment.base}/api/gastos`;

  constructor(private http: HttpClient) {}

  list(): Observable<GastoListDTO[]> {
    return this.http.get<GastoListDTO[]>(this.apiURL);
  }

  insert(obj: GastoInsertDTO): Observable<GastoListDTO> {
    return this.http.post<GastoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<GastoListDTO> {
    return this.http.get<GastoListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: GastoInsertDTO): Observable<GastoListDTO> {
    return this.http.put<GastoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Gastos de una categoría
  listarPorCategoria(idCategoria: number): Observable<GastoListDTO[]> {
    return this.http.get<GastoListDTO[]>(`${this.apiURL}/categoria/${idCategoria}`);
  }

  // Gastos entre dos fechas ("AAAA-MM-DD")
  listarPorRango(inicio: string, fin: string): Observable<GastoListDTO[]> {
    return this.http.get<GastoListDTO[]>(`${this.apiURL}/rango`, { params: { inicio, fin } });
  }
}
