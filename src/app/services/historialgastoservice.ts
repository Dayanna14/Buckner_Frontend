import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { HistorialGastoDTO } from '../models/HistorialGastoDTO';

@Injectable({
  providedIn: 'root',
})
export class Historialgastoservice {
  private apiURL = `${environment.base}/api/historial-gastos`;

  constructor(private http: HttpClient) {}

  list(): Observable<HistorialGastoDTO[]> {
    return this.http.get<HistorialGastoDTO[]>(this.apiURL);
  }

  insert(obj: HistorialGastoDTO): Observable<HistorialGastoDTO> {
    return this.http.post<HistorialGastoDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<HistorialGastoDTO> {
    return this.http.get<HistorialGastoDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: HistorialGastoDTO): Observable<HistorialGastoDTO> {
    return this.http.put<HistorialGastoDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  listarPorGasto(idGasto: number): Observable<HistorialGastoDTO[]> {
    return this.http.get<HistorialGastoDTO[]>(`${this.apiURL}/gasto/${idGasto}`);
  }
}
